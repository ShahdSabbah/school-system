<?php

namespace App\Http\Requests\Admin;

use App\Models\Teacher;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateTeacherRequest extends FormRequest
{
    // السماح بالمرور لأن بوابة الصلاحيات تتحقق من دور المدير
    public function authorize(): bool
    {
        return true;
    }

    // قواعد التحقق عند تعديل بيانات معلم حالي
    public function rules(): array
    {
        // جلب نموذج المعلم الممرر في الرابط عبر Route Model Binding
        /** @var Teacher $teacher */
        $teacher = $this->route('teacher');
        $userId = $teacher->user_id;

        return [
            // التحقق من عدم تكرار اسم المستخدم مع استثناء حساب المعلم الحالي
            'username' => ['sometimes', 'required', 'string', 'max:50', Rule::unique('users', 'username')->ignore($userId)],
            // التحقق من عدم تكرار البريد الإلكتروني في الجدولين مع استثناء المعلم الحالي
            'email' => [
                'sometimes',
                'required',
                'email',
                'max:255',
                Rule::unique('users', 'email')->ignore($userId),
                Rule::unique('teachers', 'email')->ignore($teacher->id),
            ],
            // كلمة المرور اختيارية عند التعديل؛ تُحدّث فقط إذا أدخلها المدير
            'password' => ['nullable', 'string', 'min:8'],
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'phone' => ['nullable', 'string', 'max:20'],
            'specialization' => ['nullable', 'string', 'max:100'],
            // إمكانية تفعيل أو تعطيل حساب المعلم من لوحة الإدارة
            'is_active' => ['sometimes', 'boolean'],
        ];
    }
}
