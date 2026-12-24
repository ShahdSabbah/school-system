<?php

namespace Database\Seeders;

use App\Models\Course;
use App\Models\CourseSchedule;
use App\Models\Enrollment;
use App\Models\Grade;
use App\Models\Notification;
use App\Models\Student;
use App\Models\Teacher;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        DB::transaction(function (): void {
            // 4 fixed real accounts for reliable login testing
            $admin = User::create([
                'username' => 'admin',
                'email' => 'admin@school.edu',
                'password' => 'password123',
                'role' => 'admin',
                'is_active' => true,
            ]);

            $teacherUser1 = User::create([
                'username' => 'teacher1',
                'email' => 'ahmad.hassan@school.edu',
                'password' => 'password123',
                'role' => 'teacher',
                'is_active' => true,
            ]);

            $teacher1 = Teacher::create([
                'user_id' => $teacherUser1->id,
                'name' => 'Ahmad Hassan',
                'email' => 'ahmad.hassan@school.edu',
                'phone' => '0599111222',
                'specialization' => 'Mathematics',
            ]);

            $teacherUser2 = User::create([
                'username' => 'teacher2',
                'email' => 'sara.ali@school.edu',
                'password' => 'password123',
                'role' => 'teacher',
                'is_active' => true,
            ]);

            $teacher2 = Teacher::create([
                'user_id' => $teacherUser2->id,
                'name' => 'Sara Ali',
                'email' => 'sara.ali@school.edu',
                'phone' => '0599333444',
                'specialization' => 'Computer Science',
            ]);

            $studentUser1 = User::create([
                'username' => 'student1',
                'email' => 'omar.khalid@school.edu',
                'password' => 'password123',
                'role' => 'student',
                'is_active' => true,
            ]);

            $student1 = Student::create([
                'user_id' => $studentUser1->id,
                'name' => 'Omar Khalid',
                'email' => 'omar.khalid@school.edu',
                'phone' => '0598111001',
                'address' => 'Gaza City',
                'date_of_birth' => '2009-04-15',
                'academic_year' => 'Grade 11',
            ]);

            // 20 additional students generated via Factory
            $extraStudents = Student::factory()->count(20)->create();

            $mathCourse = Course::create([
                'course_code' => 'MATH101',
                'course_name' => 'Calculus I',
                'description' => 'Limits, derivatives, and foundational calculus concepts.',
                'credit_hours' => 3,
                'teacher_id' => $teacher1->id,
            ]);

            $csCourse = Course::create([
                'course_code' => 'CS101',
                'course_name' => 'Introduction to Programming',
                'description' => 'Core programming logic, control flow, and data structures.',
                'credit_hours' => 3,
                'teacher_id' => $teacher2->id,
            ]);

            $dbCourse = Course::create([
                'course_code' => 'CS202',
                'course_name' => 'Database Systems',
                'description' => 'Relational modeling, SQL, and database normalization.',
                'credit_hours' => 3,
                'teacher_id' => $teacher2->id,
            ]);

            $semester = 'Fall';
            $academicYear = '2025/2026';

            foreach ([$mathCourse, $csCourse, $dbCourse] as $course) {
                Enrollment::create([
                    'student_id' => $student1->id,
                    'course_id' => $course->id,
                    'semester' => $semester,
                    'academic_year' => $academicYear,
                ]);
            }

            foreach ($extraStudents->take(10) as $student) {
                Enrollment::create([
                    'student_id' => $student->id,
                    'course_id' => $csCourse->id,
                    'semester' => $semester,
                    'academic_year' => $academicYear,
                ]);
            }

            Grade::create([
                'student_id' => $student1->id,
                'course_id' => $mathCourse->id,
                'teacher_id' => $teacher1->id,
                'midterm' => 26.50,
                'practical' => 18.00,
                'final' => 45.00,
                'total' => 89.50,
                'semester' => $semester,
                'academic_year' => $academicYear,
            ]);

            Grade::create([
                'student_id' => $student1->id,
                'course_id' => $csCourse->id,
                'teacher_id' => $teacher2->id,
                'midterm' => 28.00,
                'practical' => 19.50,
                'final' => 47.00,
                'total' => 94.50,
                'semester' => $semester,
                'academic_year' => $academicYear,
            ]);

            CourseSchedule::create([
                'course_id' => $mathCourse->id,
                'day_of_week' => 'Saturday',
                'start_time' => '08:30:00',
                'end_time' => '10:00:00',
                'room_location' => 'Room A-101',
            ]);

            CourseSchedule::create([
                'course_id' => $csCourse->id,
                'day_of_week' => 'Sunday',
                'start_time' => '10:15:00',
                'end_time' => '11:45:00',
                'room_location' => 'Lab B-204',
            ]);

            CourseSchedule::create([
                'course_id' => $dbCourse->id,
                'day_of_week' => 'Tuesday',
                'start_time' => '09:00:00',
                'end_time' => '10:30:00',
                'room_location' => 'Lab B-202',
            ]);

            Notification::create([
                'sender_id' => $admin->id,
                'recipient_id' => null,
                'target_role' => 'all',
                'title' => 'Welcome to Fall 2025/2026',
                'message' => 'Classes begin this Saturday. Please review your schedules.',
                'is_read' => false,
            ]);

            Notification::create([
                'sender_id' => $teacher2->user_id,
                'recipient_id' => null,
                'target_role' => 'student',
                'title' => 'CS101 Midterm Grades Published',
                'message' => 'Midterm and practical grades for CS101 are now available.',
                'is_read' => false,
            ]);
        });
    }
}
