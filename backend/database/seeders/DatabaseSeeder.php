<?php

namespace Database\Seeders;

use App\Models\Attendance;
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

/**
 * تعبئة قاعدة البيانات ببيانات تجريبية واقعية ومتكاملة وخالية من تعارضات الجدول.
 * برمجة وتطوير الباك إند: شهد صباح (Shahd Sabbah)
 */
class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        DB::transaction(function (): void {
            $semester = 'Semester 1';
            $academicYear = '2025/2026';

            // 1. حساب مدير النظام
            $admin = User::create([
                'username' => 'admin',
                'email' => 'admin@school.edu',
                'password' => 'password123',
                'role' => 'admin',
                'is_active' => true,
            ]);

            // 2. ستة معلمين بتخصصات مدرسية مختلفة (جميعهم بكلمة مرور password123)
            $teachersData = [
                ['username' => 'teacher1', 'name' => 'Ahmad Hassan', 'email' => 'ahmad.hassan@school.edu', 'phone' => '0599111222', 'specialization' => 'Mathematics'],
                ['username' => 'teacher2', 'name' => 'Sara Ali', 'email' => 'sara.ali@school.edu', 'phone' => '0599333444', 'specialization' => 'Computer Science'],
                ['username' => 'teacher3', 'name' => 'Khaled Mansour', 'email' => 'khaled.mansour@school.edu', 'phone' => '0599555101', 'specialization' => 'Physics'],
                ['username' => 'teacher4', 'name' => 'Lina Yousef', 'email' => 'lina.yousef@school.edu', 'phone' => '0599555102', 'specialization' => 'English Language'],
                ['username' => 'teacher5', 'name' => 'Youssef Nasser', 'email' => 'youssef.nasser@school.edu', 'phone' => '0599555103', 'specialization' => 'Chemistry'],
                ['username' => 'teacher6', 'name' => 'Rana Darwish', 'email' => 'rana.darwish@school.edu', 'phone' => '0599555104', 'specialization' => 'Arabic Language'],
            ];

            $teachers = [];
            foreach ($teachersData as $item) {
                $user = User::create([
                    'username' => $item['username'],
                    'email' => $item['email'],
                    'password' => 'password123',
                    'role' => 'teacher',
                    'is_active' => true,
                ]);

                $teachers[$item['username']] = Teacher::create([
                    'user_id' => $user->id,
                    'name' => $item['name'],
                    'email' => $item['email'],
                    'phone' => $item['phone'],
                    'specialization' => $item['specialization'],
                ]);
            }

            // 3. 25 طالباً بأسماء عربية واقعية موزعين على الصفوف العاشر والحادي عشر والثاني عشر
            $studentsData = [
                ['username' => 'student1', 'name' => 'Omar Khalid', 'email' => 'omar.khalid@school.edu', 'year' => 'Grade 11', 'city' => 'Gaza City'],
                ['username' => 'student2', 'name' => 'Nour Al-Masri', 'email' => 'nour.masri@school.edu', 'year' => 'Grade 11', 'city' => 'Al-Rimal'],
                ['username' => 'student3', 'name' => 'Yazan Abu Zayd', 'email' => 'yazan.zayd@school.edu', 'year' => 'Grade 12', 'city' => 'Khan Younis'],
                ['username' => 'student4', 'name' => 'Tala Hamdan', 'email' => 'tala.hamdan@school.edu', 'year' => 'Grade 10', 'city' => 'Gaza City'],
                ['username' => 'student5', 'name' => 'Kareem Shaheen', 'email' => 'kareem.shaheen@school.edu', 'year' => 'Grade 11', 'city' => 'Deir Al-Balah'],
                ['username' => 'student6', 'name' => 'Hala Baraka', 'email' => 'hala.baraka@school.edu', 'year' => 'Grade 12', 'city' => 'Al-Nuseirat'],
                ['username' => 'student7', 'name' => 'Ziad Abu Libdeh', 'email' => 'ziad.libdeh@school.edu', 'year' => 'Grade 10', 'city' => 'Gaza City'],
                ['username' => 'student8', 'name' => 'Dana Qassem', 'email' => 'dana.qassem@school.edu', 'year' => 'Grade 11', 'city' => 'Al-Rimal'],
                ['username' => 'student9', 'name' => 'Tariq Al-Khatib', 'email' => 'tariq.khatib@school.edu', 'year' => 'Grade 12', 'city' => 'Rafah'],
                ['username' => 'student10', 'name' => 'Maya Suleiman', 'email' => 'maya.suleiman@school.edu', 'year' => 'Grade 10', 'city' => 'Jabalia'],
                ['username' => 'student11', 'name' => 'Adam Jaber', 'email' => 'adam.jaber@school.edu', 'year' => 'Grade 11', 'city' => 'Gaza City'],
                ['username' => 'student12', 'name' => 'Salma Awad', 'email' => 'salma.awad@school.edu', 'year' => 'Grade 12', 'city' => 'Khan Younis'],
                ['username' => 'student13', 'name' => 'Rami Al-Shareef', 'email' => 'rami.shareef@school.edu', 'year' => 'Grade 10', 'city' => 'Al-Rimal'],
                ['username' => 'student14', 'name' => 'Lama Haddad', 'email' => 'lama.haddad@school.edu', 'year' => 'Grade 11', 'city' => 'Deir Al-Balah'],
                ['username' => 'student15', 'name' => 'Firas Nassar', 'email' => 'firas.nassar@school.edu', 'year' => 'Grade 12', 'city' => 'Gaza City'],
                ['username' => 'student16', 'name' => 'Reem Zaher', 'email' => 'reem.zaher@school.edu', 'year' => 'Grade 10', 'city' => 'Al-Nuseirat'],
                ['username' => 'student17', 'name' => 'Bilal Odeh', 'email' => 'bilal.odeh@school.edu', 'year' => 'Grade 11', 'city' => 'Jabalia'],
                ['username' => 'student18', 'name' => 'Jana Musleh', 'email' => 'jana.musleh@school.edu', 'year' => 'Grade 12', 'city' => 'Al-Rimal'],
                ['username' => 'student19', 'name' => 'Sami Hijazi', 'email' => 'sami.hijazi@school.edu', 'year' => 'Grade 10', 'city' => 'Gaza City'],
                ['username' => 'student20', 'name' => 'Razan Abu Amr', 'email' => 'razan.amr@school.edu', 'year' => 'Grade 11', 'city' => 'Khan Younis'],
                ['username' => 'student21', 'name' => 'Mahmoud Saleh', 'email' => 'mahmoud.saleh@school.edu', 'year' => 'Grade 12', 'city' => 'Deir Al-Balah'],
                ['username' => 'student22', 'name' => 'Leen Khoury', 'email' => 'leen.khoury@school.edu', 'year' => 'Grade 10', 'city' => 'Gaza City'],
                ['username' => 'student23', 'name' => 'Wael Al-Najjar', 'email' => 'wael.najjar@school.edu', 'year' => 'Grade 11', 'city' => 'Rafah'],
                ['username' => 'student24', 'name' => 'Sawsan Radwan', 'email' => 'sawsan.radwan@school.edu', 'year' => 'Grade 12', 'city' => 'Al-Rimal'],
                ['username' => 'student25', 'name' => 'Hamza Barakat', 'email' => 'hamza.barakat@school.edu', 'year' => 'Grade 10', 'city' => 'Gaza City'],
            ];

            $students = [];
            foreach ($studentsData as $index => $item) {
                $user = User::create([
                    'username' => $item['username'],
                    'email' => $item['email'],
                    'password' => 'password123',
                    'role' => 'student',
                    'is_active' => true,
                ]);

                $birthYear = match ($item['year']) {
                    'Grade 12' => 2008,
                    'Grade 11' => 2009,
                    default => 2010,
                };

                $students[] = Student::create([
                    'user_id' => $user->id,
                    'name' => $item['name'],
                    'email' => $item['email'],
                    'phone' => sprintf('0598%06d', 100001 + $index),
                    'address' => $item['city'],
                    'date_of_birth' => sprintf('%d-%02d-%02d', $birthYear, ($index % 12) + 1, ($index % 25) + 1),
                    'academic_year' => $item['year'],
                ]);
            }

            // 4. ثماني مواد دراسية فعالة تغطي جميع المعلمين
            $courses = [
                'MATH101' => Course::create([
                    'course_code' => 'MATH101',
                    'course_name' => 'Calculus I',
                    'description' => 'Limits, derivatives, continuity, and foundational calculus applications.',
                    'credit_hours' => 3,
                    'teacher_id' => $teachers['teacher1']->id,
                    'status' => 'active',
                ]),
                'MATH201' => Course::create([
                    'course_code' => 'MATH201',
                    'course_name' => 'Linear Algebra',
                    'description' => 'Matrices, determinants, vector spaces, and linear transformations.',
                    'credit_hours' => 3,
                    'teacher_id' => $teachers['teacher1']->id,
                    'status' => 'active',
                ]),
                'CS101' => Course::create([
                    'course_code' => 'CS101',
                    'course_name' => 'Introduction to Programming',
                    'description' => 'Core programming logic, control flow, functions, and data structures.',
                    'credit_hours' => 3,
                    'teacher_id' => $teachers['teacher2']->id,
                    'status' => 'active',
                ]),
                'CS202' => Course::create([
                    'course_code' => 'CS202',
                    'course_name' => 'Database Systems',
                    'description' => 'Relational modeling, SQL queries, indexing, and normalization.',
                    'credit_hours' => 3,
                    'teacher_id' => $teachers['teacher2']->id,
                    'status' => 'active',
                ]),
                'PHYS101' => Course::create([
                    'course_code' => 'PHYS101',
                    'course_name' => 'General Physics',
                    'description' => 'Classical mechanics, kinematics, energy, and wave motion.',
                    'credit_hours' => 3,
                    'teacher_id' => $teachers['teacher3']->id,
                    'status' => 'active',
                ]),
                'ENG102' => Course::create([
                    'course_code' => 'ENG102',
                    'course_name' => 'Academic English',
                    'description' => 'Reading comprehension, academic writing, and presentation skills.',
                    'credit_hours' => 2,
                    'teacher_id' => $teachers['teacher4']->id,
                    'status' => 'active',
                ]),
                'CHEM101' => Course::create([
                    'course_code' => 'CHEM101',
                    'course_name' => 'General Chemistry',
                    'description' => 'Atomic structure, chemical bonding, stoichiometry, and reactions.',
                    'credit_hours' => 3,
                    'teacher_id' => $teachers['teacher5']->id,
                    'status' => 'active',
                ]),
                'ARAB101' => Course::create([
                    'course_code' => 'ARAB101',
                    'course_name' => 'Arabic Literature',
                    'description' => 'Classical and modern Arabic texts, rhetoric, and composition.',
                    'credit_hours' => 2,
                    'teacher_id' => $teachers['teacher6']->id,
                    'status' => 'active',
                ]),
            ];

            // 5. جدول أسبوعي كامل (16 حصة من السبت إلى الخميس) بدون أي تداخل للمعلمين أو القاعات أو الطلاب
            $scheduleRows = [
                // Saturday
                ['MATH101', 'Saturday', '08:30:00', '10:00:00', 'Room A-101'],
                ['PHYS101', 'Saturday', '10:15:00', '11:45:00', 'Lab P-105'],
                ['ENG102', 'Saturday', '12:00:00', '13:30:00', 'Room C-201'],
                // Sunday
                ['CHEM101', 'Sunday', '08:30:00', '10:00:00', 'Lab C-110'],
                ['CS101', 'Sunday', '10:15:00', '11:45:00', 'Lab B-204'],
                ['ARAB101', 'Sunday', '12:00:00', '13:30:00', 'Room D-102'],
                // Monday
                ['MATH201', 'Monday', '08:30:00', '10:00:00', 'Room A-103'],
                ['CS202', 'Monday', '10:15:00', '11:45:00', 'Lab B-202'],
                ['PHYS101', 'Monday', '12:00:00', '13:30:00', 'Lab P-105'],
                // Tuesday
                ['ARAB101', 'Tuesday', '08:30:00', '10:00:00', 'Room D-102'],
                ['CS202', 'Tuesday', '10:15:00', '11:45:00', 'Lab B-202'],
                ['MATH101', 'Tuesday', '12:00:00', '13:30:00', 'Room A-101'],
                // Wednesday
                ['ENG102', 'Wednesday', '08:30:00', '10:00:00', 'Room C-201'],
                ['CHEM101', 'Wednesday', '10:15:00', '11:45:00', 'Lab C-110'],
                ['CS101', 'Wednesday', '12:00:00', '13:30:00', 'Lab B-204'],
                // Thursday
                ['MATH201', 'Thursday', '09:00:00', '10:30:00', 'Room A-103'],
            ];

            foreach ($scheduleRows as [$code, $day, $start, $end, $room]) {
                CourseSchedule::create([
                    'course_id' => $courses[$code]->id,
                    'day_of_week' => $day,
                    'start_time' => $start,
                    'end_time' => $end,
                    'room_location' => $room,
                ]);
            }

            // 6. توزيع واقعي لتسجيلات الطلاب على جميع المواد
            $courseEnrollmentMap = [
                'MATH101' => [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
                'MATH201' => [2, 5, 8, 11, 14, 17, 20, 23],
                'CS101' => [0, 1, 3, 4, 6, 7, 9, 10, 12, 13, 15, 16, 18, 19],
                'CS202' => [0, 1, 2, 5, 8, 11, 14, 17, 20, 23],
                'PHYS101' => [0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22],
                'ENG102' => [0, 1, 3, 5, 7, 9, 11, 13, 15, 17, 19, 21, 23, 24],
                'CHEM101' => [3, 4, 6, 9, 12, 13, 15, 16, 19, 22, 24],
                'ARAB101' => [1, 3, 5, 7, 10, 13, 16, 18, 21, 22, 24],
            ];

            // نمط علامات متوازن (ممتاز / جيد جداً / جيد / مقبول / راسب) لإظهار إحصائيات ورسوم بيانية واقعية
            $gradePatterns = [
                [28.0, 19.0, 47.0], // 94
                [26.5, 18.0, 45.0], // 89.5
                [25.0, 17.5, 42.0], // 84.5
                [23.5, 16.0, 39.0], // 78.5
                [21.0, 15.0, 36.0], // 72
                [18.5, 14.0, 32.0], // 64.5
                [16.0, 12.0, 29.0], // 57
                [12.0, 10.0, 22.0], // 44 (Fail)
                [27.0, 18.5, 44.0], // 89.5
                [20.0, 15.5, 34.5], // 70
            ];

            // آخر 5 أيام دوام مدرسي لتعبئة سجلات حضور وغياب واقعية
            $attendanceDates = [
                '2026-12-20',
                '2026-12-22',
                '2026-12-24',
                '2026-12-26',
                '2026-12-28',
            ];

            foreach ($courseEnrollmentMap as $code => $studentIndexes) {
                $course = $courses[$code];

                foreach ($studentIndexes as $pos => $studentIdx) {
                    $student = $students[$studentIdx];

                    Enrollment::create([
                        'student_id' => $student->id,
                        'course_id' => $course->id,
                        'semester' => $semester,
                        'academic_year' => $academicYear,
                    ]);

                    // رصد علامات لجميع المسجلين مع إبقاء عدد بسيط قيد الرصد
                    if (! ($code === 'ARAB101' && $pos >= 8)) {
                        [$midterm, $practical, $final] = $gradePatterns[($studentIdx + $pos) % count($gradePatterns)];
                        // ضمان درجات قوية ومميزة لحساب Omar Khalid التجريبي
                        if ($studentIdx === 0) {
                            [$midterm, $practical, $final] = match ($code) {
                                'CS101' => [28.0, 19.5, 47.0],
                                'MATH101' => [26.5, 18.0, 45.0],
                                'CS202' => [25.5, 18.0, 42.5],
                                'PHYS101' => [24.0, 16.5, 38.0],
                                default => [27.0, 17.5, 43.0],
                            };
                        }

                        Grade::create([
                            'student_id' => $student->id,
                            'course_id' => $course->id,
                            'teacher_id' => $course->teacher_id,
                            'midterm' => $midterm,
                            'practical' => $practical,
                            'final' => $final,
                            'total' => round($midterm + $practical + $final, 2),
                            'semester' => $semester,
                            'academic_year' => $academicYear,
                        ]);
                    }

                    // تسجيل الحضور والغياب بتوزيع واقعي (~78% حاضر، ~10% متأخر، ~12% غائب)
                    foreach ($attendanceDates as $dIdx => $date) {
                        $bucket = ($studentIdx * 3 + $pos * 7 + $dIdx * 5) % 20;
                        if ($studentIdx === 0 && $dIdx !== 2) {
                            $status = 'present';
                            $note = null;
                        } elseif ($bucket < 15) {
                            $status = 'present';
                            $note = null;
                        } elseif ($bucket < 17) {
                            $status = 'late';
                            $note = 'Arrived 10 minutes late';
                        } else {
                            $status = 'absent';
                            $note = $dIdx % 2 === 0 ? 'Excused absence' : 'Unexcused absence';
                        }

                        Attendance::create([
                            'student_id' => $student->id,
                            'course_id' => $course->id,
                            'teacher_id' => $course->teacher_id,
                            'attendance_date' => $date,
                            'status' => $status,
                            'notes' => $note,
                        ]);
                    }
                }
            }

            // 7. إشعارات وإعلانات واقعية لجميع الأدوار
            Notification::create([
                'sender_id' => $admin->id,
                'recipient_id' => null,
                'target_role' => 'all',
                'title' => 'Welcome to Semester 1 - 2025/2026',
                'message' => 'Classes run Saturday through Thursday. Please review your updated weekly schedule.',
                'is_read' => false,
            ]);

            Notification::create([
                'sender_id' => $admin->id,
                'recipient_id' => null,
                'target_role' => 'teacher',
                'title' => 'Attendance Submission Reminder',
                'message' => 'Please record daily attendance for all assigned courses before 3:00 PM.',
                'is_read' => false,
            ]);

            Notification::create([
                'sender_id' => $teachers['teacher2']->user_id,
                'recipient_id' => null,
                'target_role' => 'student',
                'title' => 'CS101 Midterm Grades Published',
                'message' => 'Midterm and practical grades for CS101 are now available in your portal.',
                'is_read' => false,
            ]);

            Notification::create([
                'sender_id' => $teachers['teacher1']->user_id,
                'recipient_id' => null,
                'target_role' => 'student',
                'title' => 'MATH101 Review Session',
                'message' => 'An optional calculus review session will be held in Room A-101 this Thursday at 11:00 AM.',
                'is_read' => true,
            ]);

            Notification::create([
                'sender_id' => $teachers['teacher3']->user_id,
                'recipient_id' => null,
                'target_role' => 'student',
                'title' => 'Physics Lab Safety Guidelines',
                'message' => 'Please bring your lab coat and notebook to Lab P-105 starting next Monday.',
                'is_read' => false,
            ]);
        });
    }
}
