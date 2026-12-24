<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreNotificationRequest extends FormRequest
{
    // التحقق من الصلاحية يتم في RoleMiddleware (يسمح للمدير والمعلم)
    public function authorize(): bool
    {
        return true;
    }

    // قواعد التحقق من بيانات الإشعار قبل إرساله
    public function rules(): array
    {
        return [
            // الفئة المستهدفة: الجميع أو المعلمين أو الطلاب
            'target_role' => ['required', 'in:all,teacher,student'],
            // معرف المستلم اختياري في حال كان الإشعار عاماً، ومطلوب التحقق من وجوده إذا تم تحديده
            'recipient_id' => ['nullable', 'integer', 'exists:users,id'],
            'title' => ['required', 'string', 'max:150'],
            'message' => ['required', 'string'],
        ];
    }
}
