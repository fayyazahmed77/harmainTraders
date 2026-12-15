<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('price_offer_to', function (Blueprint $table) {
            if (!Schema::hasColumn('price_offer_to', 'promo_enabled')) {
                $table->boolean('promo_enabled')->default(false)->after('is_live');
            }
            if (!Schema::hasColumn('price_offer_to', 'promo_title')) {
                $table->string('promo_title', 255)->nullable()->after('promo_enabled');
            }
            if (!Schema::hasColumn('price_offer_to', 'promo_content')) {
                $table->text('promo_content')->nullable()->after('promo_title');
            }
            if (!Schema::hasColumn('price_offer_to', 'promo_image')) {
                $table->string('promo_image', 500)->nullable()->after('promo_content');
            }
        });
    }

    public function down(): void
    {
        Schema::table('price_offer_to', function (Blueprint $table) {
            $cols = array_filter(
                ['promo_enabled', 'promo_title', 'promo_content', 'promo_image'],
                fn ($c) => Schema::hasColumn('price_offer_to', $c)
            );
            if (!empty($cols)) {
                $table->dropColumn($cols);
            }
        });
    }
};
