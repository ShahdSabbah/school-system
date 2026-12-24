<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('grades', function (Blueprint $table) {
            $table->id();
            $table->foreignId('student_id')->constrained('students')->onDelete('cascade');
            $table->foreignId('course_id')->constrained('courses')->onDelete('cascade');
            $table->foreignId('teacher_id')->nullable()->constrained('teachers')->onDelete('set null');
            $table->decimal('midterm', 5, 2)->nullable();
            $table->decimal('practical', 5, 2)->nullable();
            $table->decimal('final', 5, 2)->nullable();
            $table->decimal('total', 5, 2)->nullable();
            $table->string('semester');
            $table->string('academic_year');
            $table->timestamps();

            $table->unique(['student_id', 'course_id', 'academic_year', 'semester']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('grades');
    }
};
