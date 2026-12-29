<?php

namespace Tests\Feature;

use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Notification;
use App\Models\Student;
use App\Models\Teacher;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class CourseStatusAndScheduleConflictTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    private Teacher $teacher;

    private Student $student;

    protected function setUp(): void
    {
        parent::setUp();

        $this->admin = User::factory()->admin()->create();
        $teacherUser = User::factory()->teacher()->create();
        $this->teacher = Teacher::create([
            'user_id' => $teacherUser->id,
            'name' => 'Sara Ali',
            'email' => $teacherUser->email,
            'specialization' => 'Computer Science',
        ]);

        $studentUser = User::factory()->student()->create();
        $this->student = Student::create([
            'user_id' => $studentUser->id,
            'name' => 'Omar Khalid',
            'email' => $studentUser->email,
            'academic_year' => 'Grade 11',
        ]);
    }

    public function test_deleting_course_with_enrolled_students_disables_it_and_notifies_teacher_and_students(): void
    {
        $course = Course::create([
            'course_code' => 'CS101',
            'course_name' => 'Programming',
            'credit_hours' => 3,
            'teacher_id' => $this->teacher->id,
        ]);

        Enrollment::create([
            'student_id' => $this->student->id,
            'course_id' => $course->id,
            'semester' => 'Fall',
            'academic_year' => '2025/2026',
        ]);

        Sanctum::actingAs($this->admin);

        $response = $this->deleteJson("/api/admin/courses/{$course->id}");
        $response->assertOk()
            ->assertJsonPath('disabled', true)
            ->assertJsonPath('data.status', 'disabled');

        // يجب أن تبقى المادة موجودة في قاعدة البيانات بحالة disabled
        $this->assertDatabaseHas('courses', [
            'id' => $course->id,
            'status' => 'disabled',
        ]);

        // يجب وصول إشعار لكل من الأستاذ والطالب المسجل
        $this->assertTrue(
            Notification::where('recipient_id', $this->teacher->user_id)->exists()
        );
        $this->assertTrue(
            Notification::where('recipient_id', $this->student->user_id)->exists()
        );

        // يجب ألا تظهر المادة في الصفحة الرئيسية العامة للطلاب الجدد
        $publicRes = $this->getJson('/api/public/overview');
        $publicRes->assertOk();
        $this->assertCount(0, $publicRes->json('data.courses'));

        // يجب منع تسجيل طالب جديد في مادة معطلة
        $newStudentUser = User::factory()->student()->create();
        $newStudent = Student::create([
            'user_id' => $newStudentUser->id,
            'name' => 'New Student',
            'email' => $newStudentUser->email,
            'academic_year' => 'Grade 10',
        ]);

        $this->postJson('/api/admin/enrollments', [
            'student_id' => $newStudent->id,
            'course_id' => $course->id,
            'semester' => 'Fall',
            'academic_year' => '2025/2026',
        ])->assertStatus(422);

        // يجب أن تظل ظاهرة للطالب الذي كان مسجلاً فيها مع حالة disabled
        Sanctum::actingAs($this->student->user);
        $myCoursesRes = $this->getJson('/api/student/my-courses');
        $myCoursesRes->assertOk()
            ->assertJsonPath('data.0.course_code', 'CS101')
            ->assertJsonPath('data.0.status', 'disabled');
    }

    public function test_deleting_course_without_students_hard_deletes_it(): void
    {
        $course = Course::create([
            'course_code' => 'EMPTY101',
            'course_name' => 'Empty Course',
            'credit_hours' => 2,
        ]);

        Sanctum::actingAs($this->admin);

        $this->deleteJson("/api/admin/courses/{$course->id}")
            ->assertOk()
            ->assertJsonPath('disabled', false);

        $this->assertDatabaseMissing('courses', ['id' => $course->id]);
    }

    public function test_schedule_prevents_course_teacher_and_room_conflicts(): void
    {
        $courseA = Course::create([
            'course_code' => 'CS101',
            'course_name' => 'Programming',
            'credit_hours' => 3,
            'teacher_id' => $this->teacher->id,
        ]);

        $courseB = Course::create([
            'course_code' => 'CS202',
            'course_name' => 'Databases',
            'credit_hours' => 3,
            'teacher_id' => $this->teacher->id,
        ]);

        $otherTeacherUser = User::factory()->teacher()->create();
        $otherTeacher = Teacher::create([
            'user_id' => $otherTeacherUser->id,
            'name' => 'Ahmad Hassan',
            'email' => $otherTeacherUser->email,
            'specialization' => 'Math',
        ]);

        $courseC = Course::create([
            'course_code' => 'MATH101',
            'course_name' => 'Calculus',
            'credit_hours' => 3,
            'teacher_id' => $otherTeacher->id,
        ]);

        Sanctum::actingAs($this->admin);

        // إضافة الحصة الأولى بنجاح
        $this->postJson('/api/admin/schedules', [
            'course_id' => $courseA->id,
            'day_of_week' => 'Sunday',
            'start_time' => '10:15',
            'end_time' => '11:45',
            'room_location' => 'Lab B-204',
        ])->assertCreated();

        // تعارض لنفس المادة في نفس الوقت
        $this->postJson('/api/admin/schedules', [
            'course_id' => $courseA->id,
            'day_of_week' => 'Sunday',
            'start_time' => '10:15',
            'end_time' => '11:45',
            'room_location' => 'Lab B-209',
        ])->assertStatus(422);

        // تعارض لنفس الأستاذ في مادة أخرى متداخلة بالوقت
        $this->postJson('/api/admin/schedules', [
            'course_id' => $courseB->id,
            'day_of_week' => 'Sunday',
            'start_time' => '11:00',
            'end_time' => '12:30',
            'room_location' => 'Lab B-210',
        ])->assertStatus(422);

        // تعارض لنفس القاعة حتى لأستاذ ومادة مختلفة (غير حساس لحالة الأحرف)
        $this->postJson('/api/admin/schedules', [
            'course_id' => $courseC->id,
            'day_of_week' => 'Sunday',
            'start_time' => '10:30',
            'end_time' => '12:00',
            'room_location' => 'lab b-204',
        ])->assertStatus(422);

        // وقت ملاصق بدون تداخل يجب أن ينجح
        $this->postJson('/api/admin/schedules', [
            'course_id' => $courseB->id,
            'day_of_week' => 'Sunday',
            'start_time' => '11:45',
            'end_time' => '13:15',
            'room_location' => 'Lab B-204',
        ])->assertCreated();
    }

    public function test_admin_can_bulk_enroll_student_in_multiple_courses(): void
    {
        $courseA = Course::create([
            'course_code' => 'BULK101',
            'course_name' => 'Bulk Course A',
            'credit_hours' => 3,
        ]);

        $courseB = Course::create([
            'course_code' => 'BULK102',
            'course_name' => 'Bulk Course B',
            'credit_hours' => 3,
        ]);

        Sanctum::actingAs($this->admin);

        // تسجيل الطالب في مادتين دفعة واحدة
        $this->postJson('/api/admin/enrollments', [
            'student_id' => $this->student->id,
            'course_ids' => [$courseA->id, $courseB->id],
            'semester' => 'Fall',
            'academic_year' => '2025/2026',
        ])->assertCreated()
            ->assertJsonPath('enrolled_count', 2)
            ->assertJsonPath('skipped_count', 0);

        $this->assertDatabaseHas('enrollments', [
            'student_id' => $this->student->id,
            'course_id' => $courseA->id,
        ]);
        $this->assertDatabaseHas('enrollments', [
            'student_id' => $this->student->id,
            'course_id' => $courseB->id,
        ]);
    }

    public function test_student_enrollment_rejects_overlapping_course_schedules(): void
    {
        $otherTeacherUser = User::factory()->teacher()->create();
        $otherTeacher = Teacher::create([
            'user_id' => $otherTeacherUser->id,
            'name' => 'Ahmad Hassan',
            'email' => $otherTeacherUser->email,
            'specialization' => 'Math',
        ]);

        $courseA = Course::create([
            'course_code' => 'CS101',
            'course_name' => 'Programming',
            'credit_hours' => 3,
            'teacher_id' => $this->teacher->id,
        ]);

        $courseB = Course::create([
            'course_code' => 'MATH101',
            'course_name' => 'Calculus',
            'credit_hours' => 3,
            'teacher_id' => $otherTeacher->id,
        ]);

        $courseC = Course::create([
            'course_code' => 'PHYS101',
            'course_name' => 'Physics',
            'credit_hours' => 3,
            'teacher_id' => $otherTeacher->id,
        ]);

        Sanctum::actingAs($this->admin);

        // مادتان لأساتذة مختلفين وقاعات مختلفة لكنهما بنفس الوقت تماماً
        $this->postJson('/api/admin/schedules', [
            'course_id' => $courseA->id,
            'day_of_week' => 'Sunday',
            'start_time' => '10:00',
            'end_time' => '11:30',
            'room_location' => 'Room A-1',
        ])->assertCreated();

        $this->postJson('/api/admin/schedules', [
            'course_id' => $courseB->id,
            'day_of_week' => 'Sunday',
            'start_time' => '10:30',
            'end_time' => '12:00',
            'room_location' => 'Room B-2',
        ])->assertCreated();

        // مادة ثالثة بدون تعارض
        $this->postJson('/api/admin/schedules', [
            'course_id' => $courseC->id,
            'day_of_week' => 'Sunday',
            'start_time' => '12:00',
            'end_time' => '13:30',
            'room_location' => 'Room C-3',
        ])->assertCreated();

        // 1. منع التسجيل الجماعي إذا كانت مادتان مختارتان تتعارضان زمنياً
        $this->postJson('/api/admin/enrollments', [
            'student_id' => $this->student->id,
            'course_ids' => [$courseA->id, $courseB->id],
            'semester' => 'Fall',
            'academic_year' => '2025/2026',
        ])->assertStatus(422)
            ->assertJsonFragment(['message' => 'Student schedule conflict: CS101 overlaps with MATH101 on Sunday (10:30 - 12:00).']);

        // 2. تسجيل الطالب في CS101 + PHYS101 بدون تعارض ينجح
        $this->postJson('/api/admin/enrollments', [
            'student_id' => $this->student->id,
            'course_ids' => [$courseA->id, $courseC->id],
            'semester' => 'Fall',
            'academic_year' => '2025/2026',
        ])->assertCreated();

        // 3. محاولة تسجيل نفس الطالب لاحقاً في MATH101 المتعارضة مع CS101 تُرفض بـ 422
        $this->postJson('/api/admin/enrollments', [
            'student_id' => $this->student->id,
            'course_id' => $courseB->id,
            'semester' => 'Fall',
            'academic_year' => '2025/2026',
        ])->assertStatus(422)
            ->assertJsonFragment(['message' => 'Student schedule conflict: MATH101 overlaps with CS101 on Sunday (10:00 - 11:30).']);
    }
}
