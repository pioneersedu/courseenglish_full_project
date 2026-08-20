<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Admin\{
    UserController,
    CountryController,
    CityController,
    CategoryController,
    BlogTagController,
    TagController,
    BlogController,
    ApplicationController,
    ContactSubmissionController,
    ReviewController,
    FaqController,
    ExchangeRateController,
    ConversionFeeController,
    BankAccountController,
    AgentController,
    ReferralProgramSettingController,
    ReferralCommissionController,
    ReferralAttributionController,
    StudentSourceController,
    CounsellorFollowupController,
    CourseSatBookingController,
    PayoutRequestController,
    AgentReferralCodeRequestController,
    GalleryController,
    LanguageSchoolController,
    LanguageSchoolBranchController,
    LanguageCourseCategoryController,
    LanguageCourseSummerCampController,
    LanguageCourseTrainingCourseController,
    LanguageOnlineCourseController,
    LanguageSchoolCourseController,
    LanguageSchoolCoursePromotionController,
    LanguageSchoolBranchCoursePromotionController,
    LanguageSchoolAccommodationPromotionController,
    LanguageSchoolPioneersDiscountController,
    LanguageSchoolPickupController,
    AccommodationTypeController,
    MealPlanController,
    BedroomTypeController,
    BathroomTypeController,
    LanguageSchoolAccommodationController,
    LanguageSchoolInsuranceController,
    AccreditationController,
    CertificationController,
    LanguageCourseWishlistController,
    LanguageCourseCompareController,
    UniversityController,
    UniversityCourseCatalogController,
    UniversityCourseController,
    LevelController,
    SubjectAreaController,
    IntakeTermController,
    ScholarshipController,
    ScholarshipApplicationController,
    UniApplicationController,
    UniversityWishlistController,
    DestinationController,
    DestinationGuideController,
    FeaturedListController,
    UniversityAccommodationRoomController,
    DashboardController,
    EmailTemplateController,
};

Route::prefix('admin')
    ->name('admin.')
    ->middleware(['auth', 'admin.only'])
    ->group(function () {

    // Dashboard
    Route::get('/dashboard', DashboardController::class)->name('dashboard');

    // ─── Users ───────────────────────────────────────────────────────
    Route::get('/users',                    [UserController::class, 'index'])->name('users.index');
    Route::get('/users/role/{role}',        [UserController::class, 'index'])->name('users.role');
    Route::get('/users/create',             [UserController::class, 'create'])->name('users.create');
    Route::post('/users',                   [UserController::class, 'store'])->name('users.store');
    Route::get('/users/{user}/edit',        [UserController::class, 'edit'])->name('users.edit');
    Route::put('/users/{user}',             [UserController::class, 'update'])->name('users.update');
    Route::patch('/users/{user}/status',    [UserController::class, 'updateStatus'])->name('users.status');
    Route::delete('/users/{user}',          [UserController::class, 'destroy'])->name('users.destroy');

    // ─── Geography ───────────────────────────────────────────────────
    Route::resource('countries', CountryController::class);
    Route::resource('cities',    CityController::class);
    Route::resource('language-schools',           LanguageSchoolController::class);
    Route::resource('language-school-branches',    LanguageSchoolBranchController::class)->except('show');
    Route::resource('language-course-categories',  LanguageCourseCategoryController::class);
    Route::resource('tags',                        TagController::class)->except('show');
    Route::resource('language-online-courses',     LanguageOnlineCourseController::class)->except('show');
    Route::resource('language-course-summer-camps', LanguageCourseSummerCampController::class)->except('show');
    Route::resource('language-course-training-courses', LanguageCourseTrainingCourseController::class)->except('show');
    Route::resource('language-school-courses',     LanguageSchoolCourseController::class);
    Route::resource('language-school-course-promotions', LanguageSchoolCoursePromotionController::class);
    Route::resource('language-school-branch-course-promotions', LanguageSchoolBranchCoursePromotionController::class)
        ->except('show')
        ->parameters(['language-school-branch-course-promotions' => 'promotion']);
    Route::resource('language-school-accommodation-promotions', LanguageSchoolAccommodationPromotionController::class)
        ->except('show')
        ->parameters(['language-school-accommodation-promotions' => 'promotion']);
    Route::resource('language-school-pioneers-discounts', LanguageSchoolPioneersDiscountController::class)
        ->parameters(['language-school-pioneers-discounts' => 'pioneers_discount'])
        ->except('show');
    Route::resource('language-school-pickups',    LanguageSchoolPickupController::class);
    Route::resource('accommodation-types',        AccommodationTypeController::class);
    Route::resource('meal-plans',                 MealPlanController::class);
    Route::resource('bedroom-types',               BedroomTypeController::class);
    Route::resource('bathroom-types',              BathroomTypeController::class);
    Route::resource('language-school-accommodations', LanguageSchoolAccommodationController::class);
    Route::resource('language-school-insurances', LanguageSchoolInsuranceController::class);
    Route::resource('accreditations',             AccreditationController::class)->except('show');
    Route::resource('certifications',             CertificationController::class)->except('show');
    Route::resource('wishlists',                  LanguageCourseWishlistController::class)->only(['index', 'destroy']);
    Route::resource('compares',                   LanguageCourseCompareController::class)->only(['index', 'destroy']);
    Route::resource('universities', UniversityController::class)->except('show');
    Route::resource('levels', LevelController::class)->except('show');
    Route::resource('subject-areas', SubjectAreaController::class)->except('show');
    Route::resource('intake-terms', IntakeTermController::class)->except('show');
    Route::resource('university-course-catalogs', UniversityCourseCatalogController::class)->except('show');
    Route::resource('university-courses', UniversityCourseController::class)->except('show');
    Route::resource('scholarships', ScholarshipController::class)->except('show');
    Route::resource('scholarship-applications', ScholarshipApplicationController::class)->only(['index', 'show', 'edit', 'update', 'destroy']);
    Route::resource('uni-applications', UniApplicationController::class)->only(['index', 'edit', 'update', 'destroy']);
    Route::resource('university-wishlists', UniversityWishlistController::class)->only(['index', 'destroy']);
    Route::resource('destinations', DestinationController::class)->except('show');
    Route::resource('destination-guides', DestinationGuideController::class)->except('show');
    Route::resource('featured-lists', FeaturedListController::class)->except('show');
    Route::resource('university-accommodation-rooms', UniversityAccommodationRoomController::class)->except('show');

    // ─── Blog ────────────────────────────────────────────────────────
    Route::resource('categories', CategoryController::class);
    Route::resource('blog-tags',  BlogTagController::class);
    Route::resource('blogs',      BlogController::class);

    // ─── Applications & Contact ──────────────────────────────────────
    Route::resource('applications',       ApplicationController::class)->except('create', 'store');
    Route::resource('contact-submissions', ContactSubmissionController::class)->only('index', 'show', 'update', 'destroy');

    // ─── Reviews & FAQs ──────────────────────────────────────────────
    Route::resource('reviews', ReviewController::class);
    Route::resource('faqs',    FaqController::class);

    // ─── Finance ─────────────────────────────────────────────────────
    Route::post('exchange-rates/refresh/gbp', [ExchangeRateController::class, 'getGbpAllRates'])
        ->name('exchange-rates.refresh-gbp');
    Route::resource('exchange-rates',  ExchangeRateController::class);
    Route::resource('conversion-fees', ConversionFeeController::class);
    Route::resource('bank-accounts', BankAccountController::class);

    // ─── Affiliates / Referrals ──────────────────────────────────────
    Route::resource('agents', AgentController::class);
    Route::get('referral-settings', [ReferralProgramSettingController::class, 'index'])->name('referral-settings.index');
    Route::get('referral-settings/{scope}/edit', [ReferralProgramSettingController::class, 'edit'])->name('referral-settings.edit');
    Route::put('referral-settings/{scope}', [ReferralProgramSettingController::class, 'update'])->name('referral-settings.update');
    Route::resource('referral-commissions', ReferralCommissionController::class)->only(['index', 'show', 'edit', 'update']);
    Route::resource('referral-attributions', ReferralAttributionController::class)->only(['index', 'show']);
    Route::resource('student-sources', StudentSourceController::class)->except(['show', 'destroy']);
    Route::resource('counsellor-followups', CounsellorFollowupController::class);
    Route::resource('payout-requests', PayoutRequestController::class)->only(['index', 'show', 'edit', 'update']);
    Route::resource('referral-code-requests', AgentReferralCodeRequestController::class)->only(['index', 'show', 'edit', 'update']);
    Route::get('course-sat-bookings', [CourseSatBookingController::class, 'index'])->name('course-sat-bookings.index');
    Route::get('course-sat-bookings/{type}/{id}', [CourseSatBookingController::class, 'show'])->name('course-sat-bookings.show');
    Route::get('course-sat-bookings/{type}/{id}/edit', [CourseSatBookingController::class, 'edit'])->name('course-sat-bookings.edit');
    Route::put('course-sat-bookings/{type}/{id}', [CourseSatBookingController::class, 'update'])->name('course-sat-bookings.update');
    Route::delete('course-sat-bookings/{type}/{id}', [CourseSatBookingController::class, 'destroy'])->name('course-sat-bookings.destroy');

    // ─── Media ───────────────────────────────────────────────────────
    Route::get('/galleries',           [GalleryController::class, 'index'])->name('galleries.index');
    Route::get('/galleries/upload',    [GalleryController::class, 'create'])->name('galleries.create');
    Route::post('/galleries',          [GalleryController::class, 'store'])->name('galleries.store');
    Route::get('/galleries/search',    [GalleryController::class, 'search'])->name('galleries.search');
    Route::post('/galleries/api-store', [GalleryController::class, 'apiStore'])->name('galleries.api-store');
    Route::delete('/galleries/{gallery}', [GalleryController::class, 'destroy'])->name('galleries.destroy');

    // ─── Email templates ─────────────────────────────────────────────
    Route::get('/emails', [EmailTemplateController::class, 'index'])->name('emails.index');
    Route::put('/emails/{emailTemplate}', [EmailTemplateController::class, 'update'])->name('emails.update');

    // ─── Settings ────────────────────────────────────────────────────
    Route::get('/settings',            [\App\Http\Controllers\Admin\SettingsController::class, 'index'])->name('settings.index');
    Route::post('/settings',           [\App\Http\Controllers\Admin\SettingsController::class, 'update'])->name('settings.update');
    Route::post('/settings/test-smtp', [\App\Http\Controllers\Admin\SettingsController::class, 'testSmtp'])->name('settings.test-smtp');

    Route::post('/cache/flush', [\App\Http\Controllers\Admin\CacheController::class, 'flush'])->name('cache.flush');
});
