<?php

namespace App\Http\Requests\Teacher;

use Illuminate\Foundation\Http\FormRequest;

class StoreMaterialRequest extends FormRequest
{
    // السماح بالمرور لأن التحقق من دور المعلم يتم في RoleMiddleware
    public function authorize(): bool
    {
        return true;
    }

    // قواعد التحقق من بيانات المذكرة والملف المرفوع قبل الحفظ
    public function rules(): array
    {
        return [
            // التأكد من وجود المادة في جدول courses
            'course_id' => ['required', 'integer', 'exists:courses,id'],
            // عنوان المذكرة الذي سيظهر للطلاب
            'title' => ['required', 'string', 'max:200'],
            'description' => ['nullable', 'string'],
            // حصر الامتدادات المسموحة وتحديد الحد الأقصى للحجم بـ 10 ميجابايت لحماية السيرفر
            'file' => ['required', 'file', 'mimes:pdf,doc,docx,ppt,pptx,zip', 'max:10240'],
        ];
    }
}
