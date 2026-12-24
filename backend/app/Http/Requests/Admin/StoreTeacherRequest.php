<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class StoreTeacherRequest extends FormRequest
{
    // السماح بالمرور لأن التحقق من دور المدير تم بالفعل في الـ Middleware
    public function authorize(): bool
    {
        return true;
    }

    // قواعد التحقق عند إنشاء حساب معلم جديد
    public function rules(): array
    {
        return [
            // اسم المستخدم يجب أن يكون فريداً في جدول الحسابات
            'username' => ['required', 'string', 'max:50', 'unique:users,username'],
            // البريد الإلكتروني يجب أن يكون غير مستخدم لا في users ولا في teachers
            'email' => ['required', 'email', 'max:255', 'unique:users,email', 'unique:teachers,email'],
            // كلمة المرور بحد أدنى 8 خانات للأمان
            'password' => ['required', 'string', 'min:8'],
            // الاسم الكامل للمعلم
            'name' => ['required', 'string', 'max:255'],
            // رقم الهاتف والتخصص اختياريان عند الإنشاء السريع
            'phone' => ['nullable', 'string', 'max:20'],
            'specialization' => ['nullable', 'string', 'max:100'],
        ];
    }
}
