<?php

namespace Tests\Feature;

use App\Models\Course;
use App\Models\Student;
use App\Models\Teacher;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PublicApiTest extends TestCase
{
    use RefreshDatabase;

    // اختبار عمل المسار العام بدون توكن وعدم كشفه أي بيانات حساسة
    public function test_public_overview_returns_safe_school_summary(): void
    {
        $teacherUser = User::factory()->teacher()->create(['email' => 'secret@school.edu']);
        $teacher = Teacher::create([
            'user_id' => $teacherUser->id,
            'name' => 'Sara Ali',
            'email' => $teacherUser->email,
            'specialization' => 'Computer Science',
        ]);

        Student::factory()->count(2)->create();

        Course::create([
            'course_code' => 'CS101',
            'course_name' => 'Intro to Programming',
            'credit_hours' => 3,
            'teacher_id' => $teacher->id,
        ]);

        $response = $this->getJson('/api/public/overview');

        $response->assertStatus(200)
            ->assertJsonPath('data.stats.students_count', 2)
            ->assertJsonPath('data.stats.teachers_count', 1)
            ->assertJsonPath('data.stats.courses_count', 1)
            ->assertJsonPath('data.courses.0.course_code', 'CS101')
            ->assertJsonMissing(['email' => 'secret@school.edu']);
    }
}
