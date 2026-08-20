<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\FrontendAppAuthController;
use App\Http\Controllers\Api\CourseEnglishController;
use App\Http\Controllers\Api\CourseEnglishArticlesController;
use App\Http\Controllers\Api\CourseEnglishAccountController;
use App\Http\Controllers\Api\CourseEnglishBookingController;
use App\Http\Controllers\Api\CourseEnglishAgentController;
use App\Http\Controllers\Api\CourseEnglishCounsellorController;
use App\Http\Controllers\Api\CourseEnglishCounsellorFollowupController;
use App\Http\Controllers\Api\CourseEnglishInteractionController;
use App\Http\Controllers\Api\CourseSatController;
use App\Http\Controllers\Api\CourseSatBookingController;

/*
|--------------------------------------------------------------------------
| Legacy shared auth (University registration + generic token helpers)
|--------------------------------------------------------------------------
*/
Route::prefix('auth')->group(function () {
    Route::post('/register', [AuthController::class, 'register'])->middleware('throttle:frontend-auth-register');
    Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:frontend-auth-login');
});

Route::post('/register', [AuthController::class, 'register'])->middleware('throttle:frontend-auth-register');

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/auth/me', [AuthController::class, 'me']);
    Route::post('/auth/logout', [AuthController::class, 'logout']);
    Route::get('/user', [AuthController::class, 'currentUser']);
});

/*
|--------------------------------------------------------------------------
| CourseEnglish (courseenglish.com) — app-scoped auth
|--------------------------------------------------------------------------
*/
Route::prefix('courseenglish/auth')->group(function () {
    Route::post('/register', [FrontendAppAuthController::class, 'registerForCourseEnglish'])->middleware('throttle:frontend-auth-register');
    Route::post('/login', [FrontendAppAuthController::class, 'loginForCourseEnglish'])->middleware('throttle:frontend-auth-login');
    Route::post('/otp/send', [FrontendAppAuthController::class, 'sendLoginOtpForCourseEnglish'])->middleware('throttle:frontend-auth-login');
    Route::post('/otp/verify', [FrontendAppAuthController::class, 'verifyLoginOtpForCourseEnglish'])->middleware('throttle:frontend-auth-login');
});

Route::prefix('courseenglish')->middleware(['auth:sanctum', 'frontend.app:courseenglish'])->group(function () {
    Route::get('/auth/me', [FrontendAppAuthController::class, 'meForCourseEnglish']);
    Route::post('/auth/logout', [FrontendAppAuthController::class, 'logoutForCourseEnglish']);
    Route::get('/user', [FrontendAppAuthController::class, 'currentCourseEnglishUser']);
});

Route::prefix('university/auth')->group(function () {
    Route::post('/register', [FrontendAppAuthController::class, 'registerForUniversity'])->middleware('throttle:frontend-auth-register');
    Route::post('/login', [FrontendAppAuthController::class, 'loginForUniversity'])->middleware('throttle:frontend-auth-login');
    Route::post('/otp/send', [FrontendAppAuthController::class, 'sendLoginOtpForUniversity'])->middleware('throttle:frontend-auth-login');
    Route::post('/otp/verify', [FrontendAppAuthController::class, 'verifyLoginOtpForUniversity'])->middleware('throttle:frontend-auth-login');
});

Route::prefix('university')->middleware(['auth:sanctum', 'frontend.app:university'])->group(function () {
    Route::get('/auth/me', [FrontendAppAuthController::class, 'meForUniversity']);
    Route::post('/auth/logout', [FrontendAppAuthController::class, 'logoutForUniversity']);
    Route::get('/user', [FrontendAppAuthController::class, 'currentUniversityUser']);
});

/*
|--------------------------------------------------------------------------
| CourseEnglish public content + account APIs (courseenglish.com)
|--------------------------------------------------------------------------
*/
Route::prefix('courseenglish')->group(function () {
    Route::get('/utilities', [CourseEnglishController::class, 'utilities']);

    Route::get('/certificates', [CourseEnglishController::class, 'certificates']);
    Route::get('/faqs', [CourseEnglishController::class, 'faqs']);
    Route::get('/offers', [CourseEnglishController::class, 'offers']);
    Route::get('/offer', [CourseEnglishController::class, 'offerPage']);

    Route::get('/online-courses', [CourseEnglishController::class, 'onlineCourses']);
    Route::get('/online-courses/{slug}', [CourseEnglishController::class, 'onlineCourseDetail']);

    Route::get('/summer-programs', [CourseEnglishController::class, 'summerPrograms']);
    Route::get('/summer-programs/{slug}', [CourseEnglishController::class, 'summerProgramDetail']);

    Route::get('/training-and-professional-courses', [CourseEnglishController::class, 'trainingCourses']);
    Route::get('/training-and-professional-courses/{slug}', [CourseEnglishController::class, 'trainingCourseDetail']);

    Route::prefix('articles')->group(function () {
        Route::get('/', [CourseEnglishArticlesController::class, 'index']);
        Route::get('/categories', [CourseEnglishArticlesController::class, 'categories']);
        Route::get('/category/{slug}', [CourseEnglishArticlesController::class, 'category']);
        Route::get('/{slug}', [CourseEnglishArticlesController::class, 'show']);
    });

    Route::get('/about', [CourseEnglishController::class, 'about']);
    Route::get('/university-admissions', [CourseEnglishController::class, 'universityAdmissions']);
    Route::get('/travel-and-tourism', [CourseEnglishController::class, 'travelAndTourism']);
    Route::get('/contact-us', [CourseEnglishController::class, 'contactPage']);
    Route::post('/contact-us/submit', [CourseEnglishController::class, 'contactSubmit']);

    Route::prefix('referrals')->group(function () {
        Route::get('/resolve', [\App\Http\Controllers\Api\ReferralController::class, 'resolve']);
        Route::post('/track-click', [\App\Http\Controllers\Api\ReferralController::class, 'trackClick']);
    });

    Route::post('/interactions/resolve', [CourseEnglishInteractionController::class, 'resolve']);

    Route::prefix('booking')->group(function () {
        Route::post('/send-otp', [CourseEnglishBookingController::class, 'sendOtp']);
        Route::post('/verify-otp', [CourseEnglishBookingController::class, 'verifyOtp']);
        Route::post('/online-course', [CourseEnglishBookingController::class, 'bookOnlineCourse']);
        Route::post('/summer-camp', [CourseEnglishBookingController::class, 'bookSummerCamp']);
        Route::post('/training-course', [CourseEnglishBookingController::class, 'bookTrainingCourse']);
    });
});

/*
|--------------------------------------------------------------------------
| CourseSat catalog + bookings (courseenglish.com primary institute flow)
|--------------------------------------------------------------------------
*/
Route::prefix('coursesat')->group(function () {
    Route::get('/home', [CourseSatController::class, 'home']);
    Route::get('/home/offers', [CourseSatController::class, 'homeOffers']);
    Route::get('/home/currencies', [CourseSatController::class, 'homeCurrencies']);
    Route::get('/home/online', [CourseSatController::class, 'homeOnline']);
    Route::get('/home/summer', [CourseSatController::class, 'homeSummer']);
    Route::get('/home/blogs', [CourseSatController::class, 'homeBlogs']);
    Route::get('/home/reviews', [CourseSatController::class, 'homeReviews']);
    Route::get('/language-institutes', [CourseSatController::class, 'languageInstitutes']);
    Route::get('/language-institutes/{slug}', [CourseSatController::class, 'languageInstituteDetail']);

    Route::post('/bookings/language-course', [CourseSatBookingController::class, 'storeLanguageCourse']);
    Route::post('/bookings/online-course', [CourseSatBookingController::class, 'storeOnlineCourse']);
});

/*
|--------------------------------------------------------------------------
| Authenticated CourseEnglish student + agent APIs
|--------------------------------------------------------------------------
*/
Route::middleware(['auth:sanctum', 'frontend.app:courseenglish'])->group(function () {
    Route::prefix('courseenglish')->group(function () {
        Route::get('/wishlist', [CourseEnglishAccountController::class, 'wishlist']);
        Route::post('/wishlist/add', [CourseEnglishAccountController::class, 'wishlistAdd']);
        Route::post('/wishlist/remove', [CourseEnglishAccountController::class, 'wishlistRemove']);

        Route::get('/compare', [CourseEnglishAccountController::class, 'compare']);
        Route::post('/compare/add', [CourseEnglishAccountController::class, 'compareAdd']);
        Route::post('/compare/remove', [CourseEnglishAccountController::class, 'compareRemove']);

        Route::get('/student/me', [CourseEnglishAccountController::class, 'studentMe']);
        Route::post('/student/profile', [CourseEnglishAccountController::class, 'studentUpdateProfile']);
        Route::get('/student/bookings', [CourseEnglishAccountController::class, 'studentBookings']);
        Route::get('/student/bookings/{referenceNo}/pdf', [CourseEnglishAccountController::class, 'studentBookingPdf']);
        Route::get('/student/bookings/{referenceNo}', [CourseEnglishAccountController::class, 'studentBookingShow']);
        Route::get('/student/referrals', [CourseEnglishAccountController::class, 'studentReferrals']);
        Route::post('/student/referrals', [CourseEnglishAccountController::class, 'studentJoinReferralProgram']);
        Route::post('/student/referrals/join', [CourseEnglishAccountController::class, 'studentJoinReferralProgram']);
        Route::get('/student/referrals/attributions', [CourseEnglishAccountController::class, 'studentReferralAttributions']);
        Route::get('/student/referrals/commissions', [CourseEnglishAccountController::class, 'studentReferralCommissions']);
        Route::get('/student/payouts', [CourseEnglishAccountController::class, 'studentPayouts']);
        Route::post('/student/payouts', [CourseEnglishAccountController::class, 'studentCreatePayout']);
        Route::post('/interactions/merge', [CourseEnglishInteractionController::class, 'merge']);

        Route::post('/booking/set-password', [CourseEnglishBookingController::class, 'setPassword']);
    });

    Route::prefix('agent')->group(function () {
        Route::get('/me', [CourseEnglishAgentController::class, 'me']);
        Route::post('/profile', [CourseEnglishAgentController::class, 'updateProfile']);
        Route::get('/payouts', [CourseEnglishAgentController::class, 'payouts']);
        Route::post('/payouts', [CourseEnglishAgentController::class, 'createPayout']);
        Route::get('/wallet', [CourseEnglishAgentController::class, 'wallet']);
        Route::get('/commissions', [CourseEnglishAgentController::class, 'commissions']);
        Route::get('/overview', [CourseEnglishAgentController::class, 'overview']);
        Route::get('/referrals', [CourseEnglishAgentController::class, 'referrals']);
        Route::post('/referrals/code-request', [CourseEnglishAgentController::class, 'requestReferralCodeChange']);
        Route::put('/referrals/code', [CourseEnglishAgentController::class, 'requestReferralCodeChange']);
        Route::post('/referrals', [CourseEnglishAgentController::class, 'refreshReferral']);
        Route::get('/students', [CourseEnglishAgentController::class, 'students']);
        Route::get('/students/{student}', [CourseEnglishAgentController::class, 'showStudent']);
        Route::get('/default-student-source', [CourseEnglishAgentController::class, 'defaultStudentSource']);
        Route::get('/bookings', [CourseEnglishAgentController::class, 'listBookings']);
        Route::get('/bookings/{type}/{id}/pdf/student', [CourseEnglishAgentController::class, 'bookingPdfStudent']);
        Route::get('/bookings/{type}/{id}', [CourseEnglishAgentController::class, 'showBooking']);
        Route::post('/new-student', [CourseEnglishAgentController::class, 'newStudent']);
        Route::post('/bookings', [CourseEnglishAgentController::class, 'bookings']);
    });

    Route::prefix('counselor')->group(function () {
        Route::get('/me', [CourseEnglishCounsellorController::class, 'me']);
        Route::post('/profile', [CourseEnglishCounsellorController::class, 'updateProfile']);
        Route::get('/overview', [CourseEnglishCounsellorController::class, 'overview']);
        Route::get('/students', [CourseEnglishCounsellorController::class, 'students']);
        Route::get('/student-sources', [CourseEnglishCounsellorController::class, 'studentSources']);
        Route::post('/new-student', [CourseEnglishCounsellorController::class, 'newStudent']);
        Route::get('/students/{student}', [CourseEnglishCounsellorController::class, 'showStudent']);
        Route::put('/students/{student}', [CourseEnglishCounsellorController::class, 'updateStudent']);
        Route::get('/bookings', [CourseEnglishCounsellorController::class, 'bookings']);
        Route::get('/bookings/{type}/{id}/pdf/student', [CourseEnglishCounsellorController::class, 'bookingPdfStudent']);
        Route::get('/bookings/{type}/{id}/pdf/student-no-discount', [CourseEnglishCounsellorController::class, 'bookingPdfStudentNoDiscount']);
        Route::get('/bookings/{type}/{id}/pdf/school', [CourseEnglishCounsellorController::class, 'bookingPdfSchool']);
        Route::get('/bookings/{type}/{id}', [CourseEnglishCounsellorController::class, 'showBooking']);
        Route::post('/bookings/{type}/{id}/status', [CourseEnglishCounsellorController::class, 'updateBookingStatus']);
        Route::put('/bookings/{type}/{id}/schedule', [CourseEnglishCounsellorController::class, 'updateBookingSchedule']);
        Route::delete('/bookings/{type}/{id}', [CourseEnglishCounsellorController::class, 'destroyBooking']);
        Route::get('/quotations', [CourseEnglishCounsellorController::class, 'quotations']);
        Route::get('/quotations/{quotation}/pdf', [CourseEnglishCounsellorController::class, 'quotationPdf']);
        Route::get('/quotations/{quotation}', [CourseEnglishCounsellorController::class, 'showQuotation']);
        Route::post('/quotations/{quotation}/send', [CourseEnglishCounsellorController::class, 'sendQuotation']);
        Route::post('/quotations/{quotation}/convert', [CourseEnglishCounsellorController::class, 'convertQuotation']);

        Route::get('/followups', [CourseEnglishCounsellorFollowupController::class, 'index']);
        Route::post('/followups', [CourseEnglishCounsellorFollowupController::class, 'store']);
        Route::get('/followups/{followup}', [CourseEnglishCounsellorFollowupController::class, 'show']);
        Route::put('/followups/{followup}', [CourseEnglishCounsellorFollowupController::class, 'update']);
        Route::post('/followups/{followup}/notes', [CourseEnglishCounsellorFollowupController::class, 'addNote']);
        Route::post('/followups/{followup}/link-student', [CourseEnglishCounsellorFollowupController::class, 'linkStudent']);
        Route::post('/followups/{followup}/extend', [CourseEnglishCounsellorFollowupController::class, 'extend']);
        Route::put('/followups/{followup}/course-period', [CourseEnglishCounsellorFollowupController::class, 'setCoursePeriod']);
        Route::post('/followups/{followup}/send-checklist-mail', [CourseEnglishCounsellorFollowupController::class, 'sendChecklistMail']);
    });
});
