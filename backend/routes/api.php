<?php

use App\Http\Controllers\Api\Admin\CourseController;
use App\Http\Controllers\Api\Admin\EnrollmentController;
use App\Http\Controllers\Api\Admin\ReportController;
use App\Http\Controllers\Api\Admin\ScheduleController;
use App\Http\Controllers\Api\Admin\StudentController;
use App\Http\Controllers\Api\Admin\TeacherController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\NotificationController;
use App\Http\Controllers\Api\PublicController;
use App\Http\Controllers\Api\Student\PortalController as StudentPortalController;
use App\Http\Controllers\Api\Teacher\AttendanceController as TeacherAttendanceController;
use App\Http\Controllers\Api\Teacher\CourseController as TeacherCourseController;
use App\Http\Controllers\Api\Teacher\GradeController as TeacherGradeController;
use App\Http\Controllers\Api\Teacher\MaterialController as TeacherMaterialController;
use Illuminate\Support\Facades\Route;

// مسار عام للصفحة الرئيسية يعرض إحصائيات ومواد المدرسة بدون بيانات حساسة
Route::get('/public/overview', [PublicController::class, 'overview']);

// مسار تسجيل الدخول العام (بدون توكن)
Route::post('/auth/login', [AuthController::class, 'login']);

// مسارات محمية تتطلب وجود توكن صالح من Sanctum
Route::middleware('auth:sanctum')->group(function (): void {
    // استرجاع بيانات المستخدم الحالي وتغيير كلمة المرور
    Route::get('/auth/me', [AuthController::class, 'me']);
    Route::post('/auth/change-password', [AuthController::class, 'changePassword']);
    // تسجيل الخروج وإلغاء توكن الجلسة الحالية
    Route::post('/auth/logout', [AuthController::class, 'logout']);

    // مسارات لوحة تحكم مدير النظام (محمية ببوابة role:admin)
    Route::middleware('role:admin')->prefix('admin')->group(function (): void {
        // إدارة المعلمين والطلاب والمواد
        Route::apiResource('teachers', TeacherController::class);
        Route::apiResource('students', StudentController::class);
        Route::apiResource('courses', CourseController::class);

        // مسار مخصص لتعيين أو تغيير معلم المادة
        Route::patch('courses/{course}/assign-teacher', [CourseController::class, 'assignTeacher']);

        // تحديد مسارات تسجيل الطلاب يدوياً لأننا نحتاج العرض والإضافة والحذف فقط دون التعديل أو التفاصيل
        Route::get('enrollments', [EnrollmentController::class, 'index']);
        Route::post('enrollments', [EnrollmentController::class, 'store']);
        Route::delete('enrollments/{enrollment}', [EnrollmentController::class, 'destroy']);

        // تحديد مسارات الجدول الدراسي يدوياً للاكتفاء بالعرض والإضافة والحذف فقط
        Route::get('schedules', [ScheduleController::class, 'index']);
        Route::post('schedules', [ScheduleController::class, 'store']);
        Route::delete('schedules/{schedule}', [ScheduleController::class, 'destroy']);

        // مسارات التقارير والإحصائيات العامة وتصدير CSV وتقرير الحضور للمدير
        Route::get('reports/summary', [ReportController::class, 'summary']);
        Route::get('reports/grades', [ReportController::class, 'gradesReport']);
        Route::get('reports/grades/export', [ReportController::class, 'exportGradesCsv']);
        Route::get('reports/attendance', [ReportController::class, 'attendanceReport']);
    });

    // مسارات بوابة المعلم (محمية ببوابة role:teacher)
    Route::middleware('role:teacher')->prefix('teacher')->group(function (): void {
        // عرض المواد المكلف بها المعلم وقائمة طلاب كل مادة
        Route::get('my-courses', [TeacherCourseController::class, 'myCourses']);
        Route::get('courses/{course}/students', [TeacherCourseController::class, 'courseStudents']);

        // رصد وتعديل علامات الطلاب
        Route::post('grades', [TeacherGradeController::class, 'storeOrUpdate']);

        // عرض ورفع وحذف المذكرات التعليمية للمواد المسندة للمعلم
        Route::get('courses/{course}/materials', [TeacherMaterialController::class, 'index']);
        Route::post('materials', [TeacherMaterialController::class, 'store']);
        Route::delete('materials/{material}', [TeacherMaterialController::class, 'destroy']);

        // تسجيل وعرض الحضور والغياب لطلاب المادة
        Route::get('courses/{course}/attendance', [TeacherAttendanceController::class, 'index']);
        Route::post('courses/{course}/attendance', [TeacherAttendanceController::class, 'store']);
    });

    // مسارات بوابة الطالب (محمية ببوابة role:student، وكلها قراءة وتحميل فقط)
    Route::middleware('role:student')->prefix('student')->group(function (): void {
        Route::get('profile', [StudentPortalController::class, 'profile']);
        Route::get('my-courses', [StudentPortalController::class, 'myCourses']);
        Route::get('my-grades', [StudentPortalController::class, 'myGrades']);
        Route::get('my-attendance', [StudentPortalController::class, 'myAttendance']);
        Route::get('schedule', [StudentPortalController::class, 'schedule']);
        Route::get('courses/{course}/materials', [StudentPortalController::class, 'courseMaterials']);
        Route::get('materials/{material}/download', [StudentPortalController::class, 'downloadMaterial']);
    });

    // مسارات الإشعارات المشتركة: عرض وتحديد كمقروء لأي مستخدم مسجل، والإرسال للمدير والمعلم فقط
    Route::get('/notifications', [NotificationController::class, 'index']);
    Route::patch('/notifications/{notification}/read', [NotificationController::class, 'markAsRead']);
    Route::post('/notifications', [NotificationController::class, 'store'])->middleware('role:admin,teacher');
});
