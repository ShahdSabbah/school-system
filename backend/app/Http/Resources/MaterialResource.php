<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class MaterialResource extends JsonResource
{
    // تنسيق بيانات المذكرة التعليمية لإرسالها بصيغة JSON مرتبة للفرونت إند
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'course_id' => $this->course_id,
            'teacher_id' => $this->teacher_id,
            'title' => $this->title,
            'description' => $this->description,
            // إرجاع الاسم الأصلي للملف ونوعه وحجمه دون كشف مسار التخزين الداخلي على السيرفر
            'file_name' => $this->file_name,
            'file_type' => $this->file_type,
            'file_size' => $this->file_size,
            'created_at' => $this->created_at?->toDateTimeString(),
        ];
    }
}
