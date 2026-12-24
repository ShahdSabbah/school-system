<?php

namespace App\Http\Requests\Admin;

use App\Models\Student;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateStudentRequest extends FormRequest
{
    // السماح بالمرور لأن بوابة الصلاحيات تتحقق من دور المدير
    public function authorize(): bool
    {
        return true;
    }

    // قواعد التحقق عند تعديل بيانات طالب حالي
    public function rules(): array
    {
        // جلب سجل الطالب من الرابط لاستثناء معرفه ومعرف حسابه من فحص التكرار
        /** @var Student $student */
        $student = $this->route('student');
        $userId = $student->user_id;

        return [
            'username' => ['sometimes', 'required', 'string', 'max:50', Rule::unique('users', 'username')->ignore($userId)],
            'email' => [
                'sometimes',
                'required',
                'email',
                'max:255',
                Rule::unique('users', 'email')->ignore($userId),
                Rule::unique('students', 'email')->ignore($student->id),
            ],
            // كلمة المرور اختيارية عند التعديل
            'password' => ['nullable', 'string', 'min:8'],
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'phone' => ['nullable', 'string', 'max:20'],
            'address' => ['nullable', 'string', 'max:255'],
            'date_of_birth' => ['nullable', 'date', 'before:today'],
            'academic_year' => ['nullable', 'string', 'max:50'],
            'is_active' => ['sometimes', 'boolean'],
        ];
    }
}
