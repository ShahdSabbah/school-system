<?php

namespace Tests\Feature;

use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Student;
use App\Models\Teacher;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class TeacherApiTest extends TestCase
{
    use RefreshDatabase;

    private Teacher $teacher1;
    private Teacher $teacher2;
    private Course $course1;
    private Course $course2;
    private Student $student;

    protected function setUp(): void
    {
        parent::setUp();

        $tUser1 = User::factory()->teacher()->create();
        $this->teacher1 = Teacher::create([
            'user_id' => $tUser1->id,
            'name' => 'Teacher One',
            'email' => $tUser1->email,
        ]);

        $tUser2 = User::factory()->teacher()->create();
        $this->teacher2 = Teacher::create([
            'user_id' => $tUser2->id,
            'name' => 'Teacher Two',
            'email' => $tUser2->email,
        ]);

        $this->course1 = Course::create([
            'course_code' => 'CS101',
            'course_name' => 'Programming',
            'credit_hours' => 3,
            'teacher_id' => $this->teacher1->id,
        ]);

        $this->course2 = Course::create([
            'course_code' => 'MATH101',
            'course_name' => 'Calculus',
            'credit_hours' => 3,
            'teacher_id' => $this->teacher2->id,
        ]);

        $this->student = Student::factory()->create();

        Enrollment::create([
            'student_id' => $this->student->id,
            'course_id' => $this->course1->id,
            'semester' => 'Fall',
            'academic_year' => '2025/2026',
        ]);
    }

    // اختبار أن المعلم يرى مواده فقط ولا يستطيع الاطلاع على طلاب مادة لمعلم آخر
    public function test_teacher_only_sees_assigned_courses_and_students(): void
    {
        Sanctum::actingAs($this->teacher1->user);

        $this->getJson('/api/teacher/my-courses')
            ->assertStatus(200)
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.course_code', 'CS101');

        $this->getJson("/api/teacher/courses/{$this->course1->id}/students")
            ->assertStatus(200)
            ->assertJsonCount(1, 'data');

        // اختبار الحماية من الوصول لمادة معلم آخر (IDOR Prevention)
        $this->getJson("/api/teacher/courses/{$this->course2->id}/students")
            ->assertStatus(403);
    }

    // اختبار رصد العلامة وتحديثها وحساب المجموع تلقائياً والتحقق من الحدود
    public function test_teacher_can_upsert_grades_with_validation(): void
    {
        Sanctum::actingAs($this->teacher1->user);

        // رصد مبدئي لعلامة النصفي
        $this->postJson('/api/teacher/grades', [
            'student_id' => $this->student->id,
            'course_id' => $this->course1->id,
            'midterm' => 25,
            'semester' => 'Fall',
            'academic_year' => '2025/2026',
        ])->assertStatus(200)
            ->assertJsonPath('data.total', '25.00');

        // تحديث نفس السجل بعلامات العملي والنهائي
        $this->postJson('/api/teacher/grades', [
            'student_id' => $this->student->id,
            'course_id' => $this->course1->id,
            'midterm' => 25,
            'practical' => 18,
            'final' => 45,
            'semester' => 'Fall',
            'academic_year' => '2025/2026',
        ])->assertStatus(200)
            ->assertJsonPath('data.total', '88.00');

        $this->assertDatabaseCount('grades', 1);

        // رفض مجموع يتجاوز 100
        $this->postJson('/api/teacher/grades', [
            'student_id' => $this->student->id,
            'course_id' => $this->course1->id,
            'midterm' => 40,
            'practical' => 25,
            'final' => 50,
            'semester' => 'Fall',
            'academic_year' => '2025/2026',
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['total']);

        // رفض رصد علامة لطالب غير مسجل في المادة
        $otherStudent = Student::factory()->create();
        $this->postJson('/api/teacher/grades', [
            'student_id' => $otherStudent->id,
            'course_id' => $this->course1->id,
            'midterm' => 20,
            'semester' => 'Fall',
            'academic_year' => '2025/2026',
        ])->assertStatus(422);

        // منع المعلم من رصد علامات لمادة معلم آخر
        $this->postJson('/api/teacher/grades', [
            'student_id' => $this->student->id,
            'course_id' => $this->course2->id,
            'midterm' => 20,
            'semester' => 'Fall',
            'academic_year' => '2025/2026',
        ])->assertStatus(403);
    }

    // اختبار رفع ملف PDF وحذفه والتحقق من رفض الملفات غير المسموحة
    public function test_teacher_can_upload_and_delete_course_materials(): void
    {
        Storage::fake('public');
        Sanctum::actingAs($this->teacher1->user);

        // رفض ملف بامتداد تنفيذي خطير
        $badFile = UploadedFile::fake()->create('script.php', 10);
        $this->postJson('/api/teacher/materials', [
            'course_id' => $this->course1->id,
            'title' => 'Bad File',
            'file' => $badFile,
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['file']);

        // رفع ملف PDF صالح
        $pdf = UploadedFile::fake()->create('lecture1.pdf', 500, 'application/pdf');
        $uploadRes = $this->postJson('/api/teacher/materials', [
            'course_id' => $this->course1->id,
            'title' => 'Lecture 1',
            'file' => $pdf,
        ])->assertStatus(201);

        $materialId = $uploadRes->json('data.id');
        $this->assertDatabaseCount('course_materials', 1);

        // عرض المذكرات
        $this->getJson("/api/teacher/courses/{$this->course1->id}/materials")
            ->assertStatus(200)
            ->assertJsonCount(1, 'data');

        // حذف المذكرة وإزالتها من القرص وقاعدة البيانات
        $this->deleteJson("/api/teacher/materials/{$materialId}")->assertStatus(200);
        $this->assertDatabaseCount('course_materials', 0);
        $this->assertEmpty(Storage::disk('public')->allFiles('materials'));
    }
}
