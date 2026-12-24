<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class StoreStudentRequest extends FormRequest
{
    // السماح بالمرور لأن التحقق من صلاحية المدير يتم في RoleMiddleware
    public function authorize(): bool
    {
        return true;
    }

    // قواعد التحقق من بيانات الطالب الجديد قبل حفظها
    public function rules(): array
    {
        return [
            'username' => ['required', 'string', 'max:50', 'unique:users,username'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email', 'unique:students,email'],
            'password' => ['required', 'string', 'min:8'],
            'name' => ['required', 'string', 'max:255'],
            'phone' => ['nullable', 'string', 'max:20'],
            'address' => ['nullable', 'string', 'max:255'],
            // تاريخ الميلاد يجب أن يكون بصيغة تاريخ صحيحة وقبل تاريخ اليوم
            'date_of_birth' => ['nullable', 'date', 'before:today'],
            'academic_year' => ['nullable', 'string', 'max:50'],
        ];
    }
}
