<?php

namespace Tests\Feature;

use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Student;
use App\Models\Teacher;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AttendanceApiTest extends TestCase
{
    use RefreshDatabase;

    // اختبار تسجيل الحضور والغياب من المعلم وعرضه للطالب والمدير وحماية الملكية
    public function test_teacher_student_and_admin_attendance_flow(): void
    {
        $admin = User::factory()->admin()->create();

        $tUser1 = User::factory()->teacher()->create();
        $teacher1 = Teacher::create([
            'user_id' => $tUser1->id,
            'name' => 'Teacher One',
            'email' => $tUser1->email,
        ]);

        $tUser2 = User::factory()->teacher()->create();
        $teacher2 = Teacher::create([
            'user_id' => $tUser2->id,
            'name' => 'Teacher Two',
            'email' => $tUser2->email,
        ]);

        $course = Course::create([
            'course_code' => 'CS101',
            'course_name' => 'Programming',
            'credit_hours' => 3,
            'teacher_id' => $teacher1->id,
        ]);

        $student1 = Student::factory()->create();
        $student2 = Student::factory()->create();

        foreach ([$student1, $student2] as $student) {
            Enrollment::create([
                'student_id' => $student->id,
                'course_id' => $course->id,
                'semester' => 'Fall',
                'academic_year' => '2025/2026',
            ]);
        }

        // منع معلم آخر من تسجيل حضور مادة لا يدرسها
        Sanctum::actingAs($teacher2->user);
        $this->postJson("/api/teacher/courses/{$course->id}/attendance", [
            'attendance_date' => '2026-12-23',
            'records' => [
                ['student_id' => $student1->id, 'status' => 'present'],
            ],
        ])->assertStatus(403);

        // المعلم المسؤول يسجل الحضور والغياب ليومين
        Sanctum::actingAs($teacher1->user);
        $this->postJson("/api/teacher/courses/{$course->id}/attendance", [
            'attendance_date' => '2026-12-22',
            'records' => [
                ['student_id' => $student1->id, 'status' => 'present', 'notes' => 'On time'],
                ['student_id' => $student2->id, 'status' => 'absent'],
            ],
        ])->assertStatus(200)
            ->assertJsonPath('saved_count', 2);

        $this->postJson("/api/teacher/courses/{$course->id}/attendance", [
            'attendance_date' => '2026-12-23',
            'records' => [
                ['student_id' => $student1->id, 'status' => 'absent'],
                ['student_id' => $student2->id, 'status' => 'late'],
            ],
        ])->assertStatus(200);

        // التحقق من كشف حضور المعلم
        $this->getJson("/api/teacher/courses/{$course->id}/attendance?date=2026-12-22")
            ->assertStatus(200)
            ->assertJsonCount(2, 'data');

        // الطالب يرى سجله ونسبة حضوره (1 حاضر من أصل 2 = 50%)
        Sanctum::actingAs($student1->user);
        $this->getJson('/api/student/my-attendance')
            ->assertStatus(200)
            ->assertJsonPath('summary.total_sessions', 2)
            ->assertJsonPath('summary.present_count', 1)
            ->assertJsonPath('summary.absent_count', 1)
            ->assertJsonPath('summary.attendance_rate', 50);

        // المدير يرى تقرير الحضور الكامل
        Sanctum::actingAs($admin);
        $this->getJson('/api/admin/reports/attendance')
            ->assertStatus(200)
            ->assertJsonPath('summary.total_records', 4)
            ->assertJsonPath('summary.present_count', 1)
            ->assertJsonPath('summary.absent_count', 2)
            ->assertJsonPath('summary.late_count', 1);
    }
}
