<?php

namespace Tests\Feature;

use App\Models\Course;
use App\Models\Student;
use App\Models\Teacher;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdminApiTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    protected function setUp(): void
    {
        parent::setUp();
        $this->admin = User::factory()->admin()->create();
    }

    // اختبار منع الطالب والمعلم من الوصول لمسارات المدير
    public function test_non_admin_cannot_access_admin_routes(): void
    {
        $studentUser = User::factory()->student()->create();
        Sanctum::actingAs($studentUser);
        $this->getJson('/api/admin/students')->assertStatus(403);
        $this->getJson('/api/admin/reports/summary')->assertStatus(403);

        $teacherUser = User::factory()->teacher()->create();
        Sanctum::actingAs($teacherUser);
        $this->getJson('/api/admin/teachers')->assertStatus(403);
        $this->postJson('/api/admin/courses', [])->assertStatus(403);
    }

    // اختبار دورة CRUD كاملة للمعلمين مع التأكد من تشفير كلمة المرور عند التعديل
    public function test_admin_can_manage_teachers_crud(): void
    {
        Sanctum::actingAs($this->admin);

        $createResponse = $this->postJson('/api/admin/teachers', [
            'username' => 'dr_khaled',
            'email' => 'khaled@school.edu',
            'password' => 'secret1234',
            'name' => 'Khaled Mansour',
            'phone' => '0599000111',
            'specialization' => 'Physics',
        ]);

        $createResponse->assertStatus(201)
            ->assertJsonPath('data.email', 'khaled@school.edu');

        $teacherId = $createResponse->json('data.id');
        $teacher = Teacher::findOrFail($teacherId);

        // تحديث الاسم وكلمة المرور مع الإبقاء على نفس الإيميل
        $this->putJson("/api/admin/teachers/{$teacherId}", [
            'email' => 'khaled@school.edu',
            'name' => 'Khaled M. Updated',
            'password' => 'newpass1234',
        ])->assertStatus(200)
            ->assertJsonPath('data.name', 'Khaled M. Updated');

        // التحقق من تشفير كلمة المرور الجديدة فعلياً في قاعدة البيانات
        $this->assertTrue(Hash::check('newpass1234', $teacher->user->fresh()->password));

        // البحث بالاسم
        $this->getJson('/api/admin/teachers?search=Updated')
            ->assertStatus(200)
            ->assertJsonCount(1, 'data');

        // الحذف الناعم (Soft Delete) يحتفظ بالسجلات في قاعدة البيانات مع تعبئة deleted_at
        $this->deleteJson("/api/admin/teachers/{$teacherId}")->assertStatus(200);
        $this->assertSoftDeleted('teachers', ['id' => $teacherId]);
        $this->assertSoftDeleted('users', ['id' => $teacher->user_id]);
    }

    // اختبار إنشاء الطالب ورفض تاريخ ميلاد مستقبلي
    public function test_admin_can_manage_students_and_validation_works(): void
    {
        Sanctum::actingAs($this->admin);

        $this->postJson('/api/admin/students', [
            'username' => 'bad_student',
            'email' => 'bad@school.edu',
            'password' => 'secret1234',
            'name' => 'Future Student',
            'date_of_birth' => now()->addYear()->format('Y-m-d'),
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['date_of_birth']);

        $response = $this->postJson('/api/admin/students', [
            'username' => 'ali_student',
            'email' => 'ali@school.edu',
            'password' => 'secret1234',
            'name' => 'Ali Nasser',
            'academic_year' => 'Grade 12',
        ]);

        $response->assertStatus(201);
        $studentId = $response->json('data.id');

        $this->getJson('/api/admin/students?academic_year=Grade%2012')
            ->assertStatus(200)
            ->assertJsonCount(1, 'data');

        $this->deleteJson("/api/admin/students/{$studentId}")->assertStatus(200);
        $this->assertSoftDeleted('students', ['id' => $studentId]);
    }

    // اختبار إدارة المواد وتعيين المعلم ومنع تكرار تسجيل الطالب في نفس المادة
    public function test_admin_can_manage_courses_enrollments_and_schedules(): void
    {
        Sanctum::actingAs($this->admin);

        $teacherUser = User::factory()->teacher()->create();
        $teacher = Teacher::create([
            'user_id' => $teacherUser->id,
            'name' => 'Huda Salem',
            'email' => $teacherUser->email,
        ]);
        $student = Student::factory()->create();

        $courseRes = $this->postJson('/api/admin/courses', [
            'course_code' => 'PHY101',
            'course_name' => 'General Physics',
            'credit_hours' => 3,
        ])->assertStatus(201);

        $courseId = $courseRes->json('data.id');

        // تعيين معلم للمادة
        $this->patchJson("/api/admin/courses/{$courseId}/assign-teacher", [
            'teacher_id' => $teacher->id,
        ])->assertStatus(200)
            ->assertJsonPath('data.teacher_id', $teacher->id);

        // تسجيل الطالب للمرة الأولى ينجح
        $this->postJson('/api/admin/enrollments', [
            'student_id' => $student->id,
            'course_id' => $courseId,
            'semester' => 'Fall',
            'academic_year' => '2025/2026',
        ])->assertStatus(201);

        // تكرار تسجيل نفس الطالب في نفس المادة والفصل يعطي 422
        $this->postJson('/api/admin/enrollments', [
            'student_id' => $student->id,
            'course_id' => $courseId,
            'semester' => 'Fall',
            'academic_year' => '2025/2026',
        ])->assertStatus(422);

        // رفض موعد حصة وقت انتهائها قبل وقت بدايتها
        $this->postJson('/api/admin/schedules', [
            'course_id' => $courseId,
            'day_of_week' => 'Sunday',
            'start_time' => '11:00',
            'end_time' => '10:00',
        ])->assertStatus(422);

        // قبول موعد حصة صحيح
        $this->postJson('/api/admin/schedules', [
            'course_id' => $courseId,
            'day_of_week' => 'Sunday',
            'start_time' => '10:00',
            'end_time' => '11:30',
            'room_location' => 'Lab 1',
        ])->assertStatus(201);
    }

    // اختبار مسار ملخص الإحصائيات وتقرير العلامات للمدير
    public function test_admin_can_view_reports_summary_and_grades(): void
    {
        Sanctum::actingAs($this->admin);
        Student::factory()->count(3)->create();
        Course::create([
            'course_code' => 'ENG101',
            'course_name' => 'English I',
            'credit_hours' => 3,
        ]);

        $this->getJson('/api/admin/reports/summary')
            ->assertStatus(200)
            ->assertJsonPath('data.total_students', 3)
            ->assertJsonPath('data.total_courses', 1)
            ->assertJsonStructure([
                'data' => [
                    'passed_count',
                    'failed_count',
                    'grade_distribution',
                    'courses_breakdown',
                ],
            ]);

        $this->getJson('/api/admin/reports/grades')->assertStatus(200);

        // اختبار تصدير تقرير العلامات بصيغة CSV
        $exportRes = $this->get('/api/admin/reports/grades/export');
        $exportRes->assertStatus(200);
        $this->assertStringContainsString('text/csv', (string) $exportRes->headers->get('Content-Type'));
    }
}
