<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class UserResource extends JsonResource
{
    // تحويل بيانات نموذج المستخدم إلى مصفوفة JSON نظيفة للفرونت إند
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'username' => $this->username,
            'email' => $this->email,
            'role' => $this->role,
            'is_active' => $this->is_active,
            // إرجاع بيانات الملف الشخصي للمعلم أو الطالب فقط، وإخفاؤها للمدير
            'profile' => $this->when(
                $this->role !== 'admin',
                fn () => $this->role === 'teacher' ? $this->teacher : $this->student
            ),
        ];
    }
}
