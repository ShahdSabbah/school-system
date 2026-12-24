<?php

namespace Tests\Feature;

use App\Models\Course;
use App\Models\CourseMaterial;
use App\Models\CourseSchedule;
use App\Models\Enrollment;
use App\Models\Grade;
use App\Models\Student;
use App\Models\Teacher;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class StudentAndNotificationApiTest extends TestCase
{
    use RefreshDatabase;

    private Student $student;
    private Teacher $teacher;
    private Course $enrolledCourse;
    private Course $otherCourse;

    protected function setUp(): void
    {
        parent::setUp();

        $tUser = User::factory()->teacher()->create();
        $this->teacher = Teacher::create([
            'user_id' => $tUser->id,
            'name' => 'Sara Ali',
            'email' => $tUser->email,
        ]);

        $this->enrolledCourse = Course::create([
            'course_code' => 'CS101',
            'course_name' => 'Intro to CS',
            'credit_hours' => 3,
            'teacher_id' => $this->teacher->id,
        ]);

        $this->otherCourse = Course::create([
            'course_code' => 'BIO101',
            'course_name' => 'Biology',
            'credit_hours' => 3,
            'teacher_id' => $this->teacher->id,
        ]);

        $this->student = Student::factory()->create();

        Enrollment::create([
            'student_id' => $this->student->id,
            'course_id' => $this->enrolledCourse->id,
            'semester' => 'Fall',
            'academic_year' => '2025/2026',
        ]);

        Grade::create([
            'student_id' => $this->student->id,
            'course_id' => $this->enrolledCourse->id,
            'teacher_id' => $this->teacher->id,
            'midterm' => 27,
            'practical' => 18,
            'final' => 45,
            'total' => 90,
            'semester' => 'Fall',
            'academic_year' => '2025/2026',
        ]);

        CourseSchedule::create([
            'course_id' => $this->enrolledCourse->id,
            'day_of_week' => 'Sunday',
            'start_time' => '09:00:00',
            'end_time' => '10:30:00',
            'room_location' => 'Lab 2',
        ]);
    }

    // اختبار وصول الطالب لملفه الشخصي ومواده وعلاماته ومعدله وجدوله الأسبوعي
    public function test_student_can_view_profile_courses_grades_and_schedule(): void
    {
        Sanctum::actingAs($this->student->user);

        $this->getJson('/api/student/profile')
            ->assertStatus(200)
            ->assertJsonPath('data.id', $this->student->id);

        $this->getJson('/api/student/my-courses')
            ->assertStatus(200)
            ->assertJsonCount(1, 'data');

        $this->getJson('/api/student/my-grades')
            ->assertStatus(200)
            ->assertJsonPath('average', 90)
            ->assertJsonCount(1, 'data');

        $this->getJson('/api/student/schedule')
            ->assertStatus(200)
            ->assertJsonCount(1, 'data');
    }

    // اختبار السماح للطالب بتحميل مذكرات مادته ومنعه من مذكرات مادة غير مسجل بها
    public function test_student_can_download_enrolled_material_only(): void
    {
        Storage::fake('public');
        $path = UploadedFile::fake()->create('notes.pdf', 200, 'application/pdf')->store('materials', 'public');

        $enrolledMaterial = CourseMaterial::create([
            'course_id' => $this->enrolledCourse->id,
            'teacher_id' => $this->teacher->id,
            'title' => 'CS Notes',
            'file_path' => $path,
            'file_name' => 'cs-notes.pdf',
            'file_size' => 200,
            'file_type' => 'pdf',
        ]);

        $otherMaterial = CourseMaterial::create([
            'course_id' => $this->otherCourse->id,
            'teacher_id' => $this->teacher->id,
            'title' => 'Bio Notes',
            'file_path' => $path,
            'file_name' => 'bio-notes.pdf',
            'file_size' => 200,
            'file_type' => 'pdf',
        ]);

        Sanctum::actingAs($this->student->user);

        $this->getJson("/api/student/courses/{$this->enrolledCourse->id}/materials")
            ->assertStatus(200)
            ->assertJsonCount(1, 'data');

        $this->get("/api/student/materials/{$enrolledMaterial->id}/download")
            ->assertStatus(200);

        // منع الوصول لمواد غير مسجل بها الطالب
        $this->getJson("/api/student/courses/{$this->otherCourse->id}/materials")
            ->assertStatus(403);
        $this->get("/api/student/materials/{$otherMaterial->id}/download")
            ->assertStatus(403);
    }

    // اختبار صلاحيات إرسال وقراءة الإشعارات وتحديدها كمقروءة
    public function test_notifications_permissions_and_read_flow(): void
    {
        $admin = User::factory()->admin()->create();

        // المدير يرسل إعلاناً عاماً للجميع
        Sanctum::actingAs($admin);
        $adminNotif = $this->postJson('/api/notifications', [
            'target_role' => 'all',
            'title' => 'Welcome',
            'message' => 'Semester starts soon.',
        ])->assertStatus(201);

        // المعلم ممنوع من إرسال إشعارات لغير الطلاب
        Sanctum::actingAs($this->teacher->user);
        $this->postJson('/api/notifications', [
            'target_role' => 'teacher',
            'title' => 'Blocked',
            'message' => 'Should fail.',
        ])->assertStatus(403);

        // المعلم يستطيع إرسال إشعار للطلاب
        $this->postJson('/api/notifications', [
            'target_role' => 'student',
            'title' => 'Exam Date',
            'message' => 'Midterm is next Monday.',
        ])->assertStatus(201);

        // الطالب ممنوع من إرسال الإشعارات
        Sanctum::actingAs($this->student->user);
        $this->postJson('/api/notifications', [
            'target_role' => 'all',
            'title' => 'Blocked',
            'message' => 'Students cannot send.',
        ])->assertStatus(403);

        // الطالب يرى الإشعارين ويحدد أحدهما كمقروء
        $this->getJson('/api/notifications')
            ->assertStatus(200)
            ->assertJsonCount(2, 'data');

        $notifId = $adminNotif->json('data.id');
        $this->patchJson("/api/notifications/{$notifId}/read")
            ->assertStatus(200)
            ->assertJsonPath('data.is_read', true);
    }
}
