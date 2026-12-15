<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('price_offer_to', function (Blueprint $table) {
            if (!Schema::hasColumn('price_offer_to', 'promo_discount_percent')) {
                $table->decimal('promo_discount_percent', 5, 2)->nullable()->after('promo_image');
            }
            if (!Schema::hasColumn('price_offer_to', 'promo_expires_at')) {
                $table->timestamp('promo_expires_at')->nullable()->after('promo_discount_percent');
            }
            if (!Schema::hasColumn('price_offer_to', 'promo_deals')) {
                $table->json('promo_deals')->nullable()->after('promo_expires_at');
            }
        });
    }

    public function down(): void
    {
        Schema::table('price_offer_to', function (Blueprint $table) {
            $cols = array_filter(
                ['promo_discount_percent', 'promo_expires_at', 'promo_deals'],
                fn ($c) => Schema::hasColumn('price_offer_to', $c)
            );
            if (!empty($cols)) {
                $table->dropColumn($cols);
            }
        });
    }
};
