<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class StudentResource extends JsonResource
{
    // تنسيق بيانات الطالب لإرسالها بصيغة JSON نظيفة للفرونت إند
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'user_id' => $this->user_id,
            'name' => $this->name,
            'email' => $this->email,
            'phone' => $this->phone,
            'address' => $this->address,
            // تنسيق تاريخ الميلاد بصيغة قياسية YYYY-MM-DD
            'date_of_birth' => $this->date_of_birth?->format('Y-m-d'),
            'academic_year' => $this->academic_year,
            'username' => $this->whenLoaded('user', fn () => $this->user->username),
            'is_active' => $this->whenLoaded('user', fn () => $this->user->is_active),
            // إرجاع عدد المواد المسجل بها الطالب عند طلب withCount('courses')
            'courses_count' => $this->whenCounted('courses'),
            'created_at' => $this->created_at?->toDateTimeString(),
        ];
    }
}
