<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CourseResource extends JsonResource
{
    // تنسيق بيانات المادة الدراسية للفرونت إند
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'course_code' => $this->course_code,
            'course_name' => $this->course_name,
            'description' => $this->description,
            'credit_hours' => $this->credit_hours,
            'status' => $this->status ?? 'active',
            'teacher_id' => $this->teacher_id,
            // إرجاع بيانات المعلم المكلف بالمادة عند تحميل العلاقة
            'teacher' => $this->whenLoaded('teacher', fn () => $this->teacher ? [
                'id' => $this->teacher->id,
                'name' => $this->teacher->name,
                'email' => $this->teacher->email,
                'specialization' => $this->teacher->specialization,
            ] : null),
            // إرجاع عدد الطلاب المسجلين في المادة عند استخدام withCount
            'students_count' => $this->whenCounted('students'),
            // إرجاع مواعيد الحصص الخاصة بالمادة عند تحميل علاقة schedules
            'schedules' => $this->whenLoaded('schedules'),
            'created_at' => $this->created_at?->toDateTimeString(),
        ];
    }
}
