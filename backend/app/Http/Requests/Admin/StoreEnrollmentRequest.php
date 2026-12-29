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

    // قواعد التحقق عند تسجيل طالب في مادة واحدة أو عدة مواد دفعة واحدة
    public function rules(): array
    {
        return [
            'student_id' => ['required', 'integer', 'exists:students,id'],
            // دعم إرسال مادة واحدة (course_id) أو مصفوفة مواد (course_ids)
            'course_id' => ['required_without:course_ids', 'integer', 'exists:courses,id'],
            'course_ids' => ['required_without:course_id', 'array', 'min:1'],
            'course_ids.*' => ['integer', 'distinct', 'exists:courses,id'],
            'semester' => ['required', 'string', 'max:30'],
            'academic_year' => ['required', 'string', 'max:20'],
        ];
    }
}
