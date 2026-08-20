<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\FrontendAuthService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Illuminate\Auth\AuthenticationException;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;

class AuthController extends Controller
{
    public function __construct(
        private readonly FrontendAuthService $frontendAuthService
    ) {
    }

    public function register(Request $request): JsonResponse
    {
        return $this->registerForApp($request, $request->input('app'));
    }

    public function registerForApp(Request $request, ?string $app = null, ?string $defaultRole = null): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['nullable', 'email', 'max:255', Rule::unique('users', 'email')],
            'password' => ['required', 'string', 'min:8'],
            'role' => ['nullable', Rule::in(\App\Models\User::LOW_LEVEL_ROLES)],
            'app' => ['nullable', Rule::in(\App\Models\User::FRONTEND_APPS)],
            'phone' => ['required', 'string', 'max:50'],
            'referral_code' => ['nullable', 'string', 'max:50'],
        ]);

        $data['app'] = $app ?? $data['app'] ?? null;
        $data['role'] = $data['role'] ?? $defaultRole;

        try {
            $payload = $this->frontendAuthService->register($data);
        } catch (ValidationException $exception) {
            throw $exception;
        }

        return response()->json($payload, 201);
    }

    public function login(Request $request): JsonResponse
    {
        return $this->loginForApp($request, $request->input('app'));
    }

    public function loginForApp(Request $request, ?string $app = null): JsonResponse
    {
        $credentials = $request->validate([
            'identifier' => ['nullable', 'string', 'max:255'],
            'email' => ['nullable', 'string', 'max:255'],
            'password' => ['required', 'string'],
            'app' => ['nullable', Rule::in(\App\Models\User::FRONTEND_APPS)],
        ]);

        if (empty($credentials['identifier']) && empty($credentials['email'])) {
            throw ValidationException::withMessages([
                'identifier' => ['Enter your phone number or email.'],
            ]);
        }

        $credentials['app'] = $app ?? $credentials['app'] ?? null;

        try {
            $payload = $this->frontendAuthService->login($credentials);
        } catch (AuthenticationException) {
            return response()->json([
                'success' => false,
                'message' => 'Invalid credentials.',
            ], 401);
        } catch (AccessDeniedHttpException) {
            return response()->json([
                'success' => false,
                'message' => 'Something went wrong. Please try again.',
            ], 403);
        } catch (ValidationException $exception) {
            throw $exception;
        }

        return response()->json($payload);
    }

    public function sendLoginOtp(Request $request): JsonResponse
    {
        return $this->sendLoginOtpForApp($request, $request->input('app'));
    }

    public function sendLoginOtpForApp(Request $request, ?string $app = null): JsonResponse
    {
        $data = $request->validate([
            'phone' => ['required', 'string', 'max:50'],
            'app' => ['nullable', Rule::in(\App\Models\User::FRONTEND_APPS)],
        ]);

        $payload = $this->frontendAuthService->sendLoginOtp(
            $data['phone'],
            $app ?? $data['app'] ?? null,
        );

        return response()->json($payload);
    }

    public function verifyLoginOtp(Request $request): JsonResponse
    {
        return $this->verifyLoginOtpForApp($request, $request->input('app'));
    }

    public function verifyLoginOtpForApp(Request $request, ?string $app = null): JsonResponse
    {
        $data = $request->validate([
            'phone' => ['required', 'string', 'max:50'],
            'otp' => ['required', 'string', 'size:6'],
            'app' => ['nullable', Rule::in(\App\Models\User::FRONTEND_APPS)],
        ]);

        try {
            $payload = $this->frontendAuthService->verifyLoginOtp(
                $data['phone'],
                $data['otp'],
                $app ?? $data['app'] ?? null,
            );
        } catch (AuthenticationException) {
            return response()->json([
                'success' => false,
                'message' => 'Invalid verification code.',
            ], 401);
        } catch (AccessDeniedHttpException) {
            return response()->json([
                'success' => false,
                'message' => 'Something went wrong. Please try again.',
            ], 403);
        }

        return response()->json($payload);
    }

    public function me(Request $request): JsonResponse
    {
        return $this->meForApp($request, $request->query('app'));
    }

    public function meForApp(Request $request, ?string $app = null): JsonResponse
    {
        return response()->json(
            $this->frontendAuthService->me($request->user(), $app)
        );
    }

    public function logout(Request $request): JsonResponse
    {
        return $this->logoutForApp($request, $request->input('app'));
    }

    public function logoutForApp(Request $request, ?string $app = null): JsonResponse
    {
        if ($app) {
            $this->frontendAuthService->assertAppAccess($request->user(), $app, true);
        }

        $this->frontendAuthService->logout($request->user());

        return response()->json([
            'success' => true,
            'message' => 'Logged out successfully.',
        ]);
    }

    public function currentUser(Request $request): JsonResponse
    {
        return $this->currentUserForApp($request, $request->query('app'));
    }

    public function currentUserForApp(Request $request, ?string $app = null): JsonResponse
    {
        $payload = $this->frontendAuthService->me($request->user(), $app);

        return response()->json($payload['user']);
    }
}
