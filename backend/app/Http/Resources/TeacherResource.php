<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class TeacherResource extends JsonResource
{
    // تنسيق بيانات المعلم لإرسالها بصيغة JSON موحدة إلى React
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'user_id' => $this->user_id,
            'name' => $this->name,
            'email' => $this->email,
            'phone' => $this->phone,
            'specialization' => $this->specialization,
            // إرجاع اسم المستخدم وحالة الحساب عند تحميل علاقة user
            'username' => $this->whenLoaded('user', fn () => $this->user->username),
            'is_active' => $this->whenLoaded('user', fn () => $this->user->is_active),
            // إرجاع عدد المواد المسندة للمعلم عند استخدام withCount('courses')
            'courses_count' => $this->whenCounted('courses'),
            'created_at' => $this->created_at?->toDateTimeString(),
        ];
    }
}
