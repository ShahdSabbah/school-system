<?php

namespace App\Http\Requests\Teacher;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

class StoreGradeRequest extends FormRequest
{
    // السماح بالمرور لأن التحقق من دور المعلم يتم في RoleMiddleware
    public function authorize(): bool
    {
        return true;
    }

    // قواعد التحقق الأساسية لقيم العلامات والبيانات المرتبطة
    public function rules(): array
    {
        return [
            'student_id' => ['required', 'integer', 'exists:students,id'],
            'course_id' => ['required', 'integer', 'exists:courses,id'],
            // كل علامة يجب أن تكون رقماً غير سالب ولا يتجاوز 100
            'midterm' => ['nullable', 'numeric', 'min:0', 'max:100'],
            'practical' => ['nullable', 'numeric', 'min:0', 'max:100'],
            'final' => ['nullable', 'numeric', 'min:0', 'max:100'],
            'semester' => ['required', 'string', 'max:30'],
            'academic_year' => ['required', 'string', 'max:20'],
        ];
    }

    // تحقق إضافي للتأكد من أن مجموع العلامات الثلاث لا يتجاوز 100
    public function after(): array
    {
        return [
            function (Validator $validator): void {
                $total = (float) ($this->input('midterm') ?? 0)
                    + (float) ($this->input('practical') ?? 0)
                    + (float) ($this->input('final') ?? 0);

                if ($total > 100) {
                    $validator->errors()->add('total', 'The sum of midterm, practical, and final scores cannot exceed 100.');
                }
            },
        ];
    }
}
