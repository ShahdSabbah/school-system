<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    // إضافة عمود حالة المادة الدراسية (active متاحة أو disabled معطلة)
    public function up(): void
    {
        Schema::table('courses', function (Blueprint $table): void {
            $table->enum('status', ['active', 'disabled'])
                ->default('active')
                ->after('teacher_id');
        });
    }

    // حذف العمود عند التراجع عن المايجريشن
    public function down(): void
    {
        Schema::table('courses', function (Blueprint $table): void {
            $table->dropColumn('status');
        });
    }
};
