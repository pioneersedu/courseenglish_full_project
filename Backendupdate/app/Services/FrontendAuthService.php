<?php

namespace App\Services;

use App\Models\User;
use App\Models\UserOtp;
use App\Support\PhoneNumber;
use Illuminate\Auth\AuthenticationException;
use App\Services\Referral\ReferralService;
use App\Services\Student\StudentSourceService;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;
use RuntimeException;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;

class FrontendAuthService
{
    public function __construct(
        private readonly ReferralService $referralService,
        private readonly StudentSourceService $studentSourceService,
        private readonly TwilioWhatsAppService $whatsAppService,
    ) {
    }

    public function register(array $data): array
    {
        $app = $this->resolveApp($data['app'] ?? null, $data['role'] ?? null);
        $role = $this->resolveRequestedRole($app, $data['role'] ?? null);

        $phone = PhoneNumber::normalize($data['phone'] ?? null);
        if (! $phone) {
            throw ValidationException::withMessages([
                'phone' => ['A valid phone number is required.'],
            ]);
        }

        if (User::query()->where('phone', $phone)->exists()) {
            throw ValidationException::withMessages([
                'phone' => ['This phone number is already registered.'],
            ]);
        }

        $email = isset($data['email']) && trim((string) $data['email']) !== ''
            ? strtolower(trim((string) $data['email']))
            : null;

        $user = User::create([
            'name' => $data['name'],
            'email' => $email,
            'phone' => $phone,
            'password' => Hash::make($data['password']),
            'role' => $role,
            'status' => 'active',
        ]);

        $user->assignPrimaryRole($role);

        if (! empty($data['referral_code'])) {
            $this->referralService->attributeUser($user->fresh(), (string) $data['referral_code'], 'code');
        }

        if ($role === 'lg_student') {
            $this->studentSourceService->assignForSignup(
                $user->fresh(),
                ! empty($data['referral_code']) ? (string) $data['referral_code'] : null,
            );

            app(\App\Services\Staff\CounsellorFollowupService::class)
                ->syncAutoFollowupForStudent($user->fresh(['studentSource', 'profile.studentSource']));
        }

        return $this->issueFrontendToken($user->fresh('roles'), $app);
    }

    public function login(array $credentials): array
    {
        $resolved = PhoneNumber::resolveIdentifier(
            $credentials['identifier'] ?? null,
            $credentials['email'] ?? null,
        );

        if (! $resolved) {
            throw new AuthenticationException('Invalid credentials.');
        }

        $user = User::with('roles')
            ->when(
                $resolved['type'] === 'email',
                fn ($q) => $q->where('email', $resolved['value']),
                fn ($q) => $q->where('phone', $resolved['value']),
            )
            ->first();

        if (! $user || ! $user->password || ! Hash::check($credentials['password'], $user->password)) {
            throw new AuthenticationException('Invalid credentials.');
        }

        return $this->completeFrontendLogin($user, $credentials['app'] ?? null);
    }

    /**
     * @return array{success: bool, message: string, debug_otp?: string}
     */
    public function sendLoginOtp(string $phoneInput, ?string $app = null): array
    {
        $phone = PhoneNumber::normalize($phoneInput);
        if (! $phone) {
            throw ValidationException::withMessages([
                'phone' => ['Enter a valid mobile number.'],
            ]);
        }

        $payload = [
            'success' => true,
            'message' => 'If an account exists for this number, a WhatsApp code was sent.',
        ];

        $user = User::with('roles')->where('phone', $phone)->first();
        if (! $user || ! $user->isFrontendUser() || $user->status !== 'active') {
            return $payload;
        }

        $resolvedApp = $this->resolveLoginApp($user, $app);
        if (! $this->userCanAccessApp($user, $resolvedApp)) {
            return $payload;
        }

        $otp = (string) random_int(100000, 999999);

        UserOtp::query()
            ->where('user_id', $user->id)
            ->where('purpose', 'login')
            ->whereNull('used_at')
            ->delete();

        UserOtp::create([
            'user_id' => $user->id,
            'purpose' => 'login',
            'code' => $otp,
            'channel' => 'whatsapp',
            'expires_at' => now()->addMinutes(5),
            'meta' => ['phone' => $phone, 'app' => $resolvedApp],
        ]);

        try {
            $this->whatsAppService->sendText(
                $phone,
                "Your Course English login code is: {$otp}. It expires in 5 minutes.",
            );
        } catch (RuntimeException $e) {
            if (! config('app.debug')) {
                throw ValidationException::withMessages([
                    'phone' => [$e->getMessage()],
                ]);
            }
        }

        if (config('app.debug')) {
            $payload['debug_otp'] = $otp;
        }

        return $payload;
    }

    public function verifyLoginOtp(string $phoneInput, string $otp, ?string $app = null): array
    {
        $phone = PhoneNumber::normalize($phoneInput);
        if (! $phone) {
            throw new AuthenticationException('Invalid verification code.');
        }

        $user = User::with('roles')->where('phone', $phone)->first();
        if (! $user) {
            throw new AuthenticationException('Invalid verification code.');
        }

        $record = UserOtp::query()
            ->where('user_id', $user->id)
            ->where('purpose', 'login')
            ->whereNull('used_at')
            ->latest('id')
            ->first();

        if (
            ! $record
            || $record->isExpired()
            || ! hash_equals((string) $record->code, trim($otp))
        ) {
            throw new AuthenticationException('Invalid verification code.');
        }

        $record->markAsUsed();

        return $this->completeFrontendLogin($user, $app ?? ($record->meta['app'] ?? null));
    }

    private function completeFrontendLogin(User $user, ?string $app = null): array
    {
        if ($user->status === 'banned') {
            throw new AccessDeniedHttpException('This account is not available.');
        }

        if ($user->status !== 'active') {
            throw new AccessDeniedHttpException('This account is not available.');
        }

        if (! $user->isFrontendUser()) {
            throw new AccessDeniedHttpException('This account cannot access frontend applications.');
        }

        $resolvedApp = $this->resolveLoginApp($user, $app);

        if (! $this->userCanAccessApp($user, $resolvedApp)) {
            throw new AccessDeniedHttpException('This account cannot access the requested application.');
        }

        $user->forceFill(['last_login_at' => now()])->save();

        return $this->issueFrontendToken($user, $resolvedApp);
    }

    public function me(User $user, ?string $app = null): array
    {
        $user->loadMissing(['profile', 'roles']);
        $effectiveApp = $app ? $this->resolveApp($app) : $this->inferPreferredApp($user);
        $this->assertAppAccess($user, $effectiveApp, true);

        return $this->buildPayload($user, $effectiveApp);
    }

    public function logout(User $user): void
    {
        $token = $user->currentAccessToken();

        if ($token) {
            $token->delete();
        }
    }

    public function assertAppAccess(User $user, string $app, bool $requireTokenAbility = false): void
    {
        if (! $user->isFrontendUser()) {
            throw new AccessDeniedHttpException('This account cannot access frontend applications.');
        }

        if (! $this->userCanAccessApp($user, $app)) {
            throw new AccessDeniedHttpException('This account cannot access the requested application.');
        }

        if ($requireTokenAbility) {
            $token = $user->currentAccessToken();

            if ($token && ! $token->can('app:'.$app)) {
                throw new AccessDeniedHttpException('This token cannot access the requested application.');
            }
        }
    }

    private function issueFrontendToken(User $user, string $app): array
    {
        $abilities = array_merge(
            ['app:'.$app],
            $user->assignedRoleSlugs()->map(fn (string $role) => 'role:'.$role)->all()
        );

        $token = $user->createToken($app.'-frontend', $abilities);

        return $this->buildPayload($user, $app, $token->plainTextToken);
    }

    private function buildPayload(User $user, string $app, ?string $plainTextToken = null): array
    {
        $roleSlugs = $user->assignedRoleSlugs()->values()->all();
        $primaryRole = $user->primaryFrontendRoleForApp($app)
            ?? ($user->role && in_array($user->role, User::LOW_LEVEL_ROLES, true) ? $user->role : null)
            ?? ($roleSlugs[0] ?? null);

        $userPayload = [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'phone' => $user->phone,
            'status' => $user->status,
            'role' => $primaryRole,
            'avatar' => $user->avatar,
            'last_login_at' => $user->last_login_at,
            'profile' => $user->profile,
        ];

        $payload = [
            'success' => true,
            'token_type' => 'Bearer',
            'user' => $userPayload,
            'roles' => $roleSlugs,
            'access' => [
                'courseenglish' => $user->canAccessCourseEnglish(),
                'university' => $user->canAccessUniversity(),
            ],
            'app' => $app,
        ];

        if ($plainTextToken) {
            $payload['access_token'] = $plainTextToken;
        }

        return $payload;
    }

    private function resolveRequestedRole(string $app, ?string $role = null): string
    {
        $resolvedRole = $role;

        if (! $resolvedRole) {
            return $app === User::APP_UNIVERSITY ? 'uni_student' : 'lg_student';
        }

        if (! in_array($resolvedRole, User::LOW_LEVEL_ROLES, true)) {
            throw ValidationException::withMessages([
                'role' => ['Only low-level frontend roles may use this endpoint.'],
            ]);
        }

        $allowedRoles = User::APP_ROLE_MAP[$app] ?? [];

        if (! in_array($resolvedRole, $allowedRoles, true)) {
            throw ValidationException::withMessages([
                'role' => ['The selected role is not allowed for this application.'],
            ]);
        }

        return $resolvedRole;
    }

    private function resolveLoginApp(User $user, ?string $requestedApp): string
    {
        if ($requestedApp) {
            return $this->resolveApp($requestedApp);
        }

        return $this->inferPreferredApp($user);
    }

    private function resolveApp(?string $app, ?string $role = null): string
    {
        if ($app && in_array($app, User::FRONTEND_APPS, true)) {
            return $app;
        }

        if ($role) {
            if (in_array($role, User::APP_ROLE_MAP[User::APP_COURSEENGLISH], true)) {
                return User::APP_COURSEENGLISH;
            }

            if (in_array($role, User::APP_ROLE_MAP[User::APP_UNIVERSITY], true)) {
                return User::APP_UNIVERSITY;
            }
        }

        return User::APP_COURSEENGLISH;
    }

    private function inferPreferredApp(User $user): string
    {
        if ($user->role && in_array($user->role, User::APP_ROLE_MAP[User::APP_UNIVERSITY], true)) {
            return User::APP_UNIVERSITY;
        }

        if ($user->role && in_array($user->role, User::APP_ROLE_MAP[User::APP_COURSEENGLISH], true)) {
            return User::APP_COURSEENGLISH;
        }

        if ($user->canAccessCourseEnglish() && ! $user->canAccessUniversity()) {
            return User::APP_COURSEENGLISH;
        }

        if ($user->canAccessUniversity() && ! $user->canAccessCourseEnglish()) {
            return User::APP_UNIVERSITY;
        }

        if ($user->hasRole('lg_agent') || $user->hasRole('lg_student') || $user->hasRole('counsellor')) {
            return User::APP_COURSEENGLISH;
        }

        return User::APP_UNIVERSITY;
    }

    private function userCanAccessApp(User $user, string $app): bool
    {
        return match ($app) {
            User::APP_COURSEENGLISH => $user->canAccessCourseEnglish(),
            User::APP_UNIVERSITY => $user->canAccessUniversity(),
            default => false,
        };
    }
}
