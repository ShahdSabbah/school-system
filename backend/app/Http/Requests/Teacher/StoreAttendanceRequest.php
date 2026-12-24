<?php

namespace App\Http\Requests\Teacher;

use Illuminate\Foundation\Http\FormRequest;

class StoreAttendanceRequest extends FormRequest
{
    // السماح بالمرور لأن التحقق من دور المعلم يتم في RoleMiddleware
    public function authorize(): bool
    {
        return true;
    }

    // قواعد التحقق عند حفظ كشف الحضور والغياب لمادة في تاريخ محدد
    public function rules(): array
    {
        return [
            'attendance_date' => ['required', 'date'],
            'records' => ['required', 'array', 'min:1'],
            'records.*.student_id' => ['required', 'integer', 'exists:students,id'],
            // حصر حالة الحضور في القيم المعتمدة فقط
            'records.*.status' => ['required', 'in:present,absent,late'],
            'records.*.notes' => ['nullable', 'string', 'max:255'],
        ];
    }
}
