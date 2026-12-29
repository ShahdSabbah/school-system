<?php

namespace App\Http\Requests\Admin;

use App\Models\Course;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateCourseRequest extends FormRequest
{
    // السماح بالمرور لأن التحقق من صلاحية المدير يتم في RoleMiddleware
    public function authorize(): bool
    {
        return true;
    }

    // قواعد التحقق عند تعديل مادة دراسية حالية
    public function rules(): array
    {
        // استثناء المادة الحالية عند فحص تفرد رمز المادة
        /** @var Course $course */
        $course = $this->route('course');

        return [
            'course_code' => ['sometimes', 'required', 'string', 'max:20', Rule::unique('courses', 'course_code')->ignore($course->id)],
            'course_name' => ['sometimes', 'required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'credit_hours' => ['sometimes', 'required', 'integer', 'min:1', 'max:12'],
            'teacher_id' => ['nullable', 'integer', 'exists:teachers,id'],
            // السماح للأدمن فقط بتغيير حالة المادة بين active و disabled
            'status' => ['sometimes', 'required', 'in:active,disabled'],
        ];
    }
}
