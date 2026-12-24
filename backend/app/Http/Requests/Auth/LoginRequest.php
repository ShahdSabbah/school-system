<?php

namespace App\Http\Requests\Auth;

use Illuminate\Foundation\Http\FormRequest;

class LoginRequest extends FormRequest
{
    // السماح لأي مستخدم زائر بإرسال طلب تسجيل الدخول
    public function authorize(): bool
    {
        return true;
    }

    // قواعد التحقق من المدخلات قبل دخولها للـ Controller
    public function rules(): array
    {
        return [
            // حقل login يقبل إما البريد الإلكتروني أو اسم المستخدم
            'login' => ['required', 'string'],
            // كلمة المرور مطلوبة ويجب أن تكون نصاً
            'password' => ['required', 'string'],
        ];
    }
}
