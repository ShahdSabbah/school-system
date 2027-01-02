<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    // إضافة عمود deleted_at لتفعيل الحذف الناعم (Soft Deletes) وحماية البيانات الأكاديمية
    public function up(): void
    {
        foreach (['users', 'teachers', 'students', 'courses'] as $tableName) {
            Schema::table($tableName, function (Blueprint $table): void {
                $table->softDeletes();
            });
        }
    }

    // إزالة عمود deleted_at عند التراجع عن المايجريشن
    public function down(): void
    {
        foreach (['users', 'teachers', 'students', 'courses'] as $tableName) {
            Schema::table($tableName, function (Blueprint $table): void {
                $table->dropSoftDeletes();
            });
        }
    }
};
