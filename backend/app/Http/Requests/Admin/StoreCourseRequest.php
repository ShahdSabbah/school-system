<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class StoreCourseRequest extends FormRequest
{
    // السماح بالمرور لأن التحقق من صلاحية المدير يتم في RoleMiddleware
    public function authorize(): bool
    {
        return true;
    }

    // قواعد التحقق عند إضافة مادة دراسية جديدة
    public function rules(): array
    {
        return [
            // رمز المادة يجب أن يكون فريداً لمنع تكرار المواد
            'course_code' => ['required', 'string', 'max:20', 'unique:courses,course_code'],
            'course_name' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            // الساعات المعتمدة يجب أن تكون رقماً صحيحاً بين 1 و 12
            'credit_hours' => ['required', 'integer', 'min:1', 'max:12'],
            // المعلم اختياري عند الإنشاء بشرط وجوده في جدول teachers إذا تم تمريره
            'teacher_id' => ['nullable', 'integer', 'exists:teachers,id'],
            // حالة المادة اختيارية وعند عدم إرسالها تأخذ القيمة الافتراضية active
            'status' => ['sometimes', 'in:active,disabled'],
        ];
    }
}
