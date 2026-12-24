<?php

namespace App\Http\Requests\Auth;

use Illuminate\Foundation\Http\FormRequest;

class ChangePasswordRequest extends FormRequest
{
    // السماح بالمرور لأن المسار محمي بـ auth:sanctum للمستخدم المسجل فقط
    public function authorize(): bool
    {
        return true;
    }

    // قواعد التحقق عند تغيير كلمة المرور للمستخدم الحالي
    public function rules(): array
    {
        return [
            // التحقق التلقائي من تطابق كلمة المرور الحالية مع المخزنة في قاعدة البيانات
            'current_password' => ['required', 'string', 'current_password'],
            // يجب أن تكون الكلمة الجديدة 8 خانات على الأقل ومطابقة للتأكيد ومختلفة عن القديمة
            'new_password' => ['required', 'string', 'min:8', 'confirmed', 'different:current_password'],
        ];
    }
}
