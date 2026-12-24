<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class EnrollmentResource extends JsonResource
{
    // تنسيق سجل تسجيل الطالب في المادة
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'student_id' => $this->student_id,
            'course_id' => $this->course_id,
            'semester' => $this->semester,
            'academic_year' => $this->academic_year,
            'student' => $this->whenLoaded('student', fn () => [
                'id' => $this->student->id,
                'name' => $this->student->name,
                'email' => $this->student->email,
                'academic_year' => $this->student->academic_year,
            ]),
            'course' => $this->whenLoaded('course', fn () => [
                'id' => $this->course->id,
                'course_code' => $this->course->course_code,
                'course_name' => $this->course->course_name,
                'credit_hours' => $this->course->credit_hours,
            ]),
            'created_at' => $this->created_at?->toDateTimeString(),
        ];
    }
}
