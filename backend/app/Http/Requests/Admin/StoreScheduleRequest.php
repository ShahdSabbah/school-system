<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class StoreScheduleRequest extends FormRequest
{
    // السماح بالمرور لأن بوابة الصلاحيات تتحقق من دور المدير
    public function authorize(): bool
    {
        return true;
    }

    // قواعد التحقق عند إضافة موعد حصة في الجدول الدراسي
    public function rules(): array
    {
        return [
            'course_id' => ['required', 'integer', 'exists:courses,id'],
            // حصر أيام الأسبوع في أيام الدوام المدرسي المعتمدة
            'day_of_week' => ['required', 'in:Saturday,Sunday,Monday,Tuesday,Wednesday,Thursday'],
            // التحقق من صيغة الوقت بالساعة والدقيقة
            'start_time' => ['required', 'date_format:H:i'],
            // يجب أن يكون وقت النهاية بعد وقت البداية منطقياً
            'end_time' => ['required', 'date_format:H:i', 'after:start_time'],
            'room_location' => ['nullable', 'string', 'max:50'],
        ];
    }
}
