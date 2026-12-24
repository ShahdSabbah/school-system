<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class StoreEnrollmentRequest extends FormRequest
{
    // السماح بالمرور لأن بوابة الصلاحيات تتحقق من دور المدير
    public function authorize(): bool
    {
        return true;
    }

    // قواعد التحقق عند تسجيل طالب في مادة دراسية
    public function rules(): array
    {
        return [
            // التأكد من وجود الطالب والمادة فعلياً في قاعدة البيانات
            'student_id' => ['required', 'integer', 'exists:students,id'],
            'course_id' => ['required', 'integer', 'exists:courses,id'],
            'semester' => ['required', 'string', 'max:30'],
            'academic_year' => ['required', 'string', 'max:20'],
        ];
    }
}
