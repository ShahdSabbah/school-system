<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'student_id',
    'course_id',
    'teacher_id',
    'midterm',
    'practical',
    'final',
    'total',
    'semester',
    'academic_year',
])]
class Grade extends Model
{
    use HasFactory;

    protected function casts(): array
    {
        return [
            'midterm' => 'decimal:2',
            'practical' => 'decimal:2',
            'final' => 'decimal:2',
            'total' => 'decimal:2',
        ];
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(Student::class);
    }

    public function course(): BelongsTo
    {
        return $this->belongsTo(Course::class);
    }

    public function teacher(): BelongsTo
    {
        return $this->belongsTo(Teacher::class);
    }
}
