<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('offer_lists', function (Blueprint $table) {
            $table->decimal('pack_ctn', 10, 2)->unsigned()->default(0)->change();
            $table->decimal('loos_ctn', 10, 2)->unsigned()->default(0)->change();
        });

        Schema::table('price_offer_to', function (Blueprint $table) {
            if (!Schema::hasColumn('price_offer_to', 'carton_tier')) {
                $table->unsignedTinyInteger('carton_tier')->default(1)->after('offertype');
            }
            if (!Schema::hasColumn('price_offer_to', 'loose_tier')) {
                $table->unsignedTinyInteger('loose_tier')->default(2)->after('carton_tier');
            }
            if (!Schema::hasColumn('price_offer_to', 'market_tier')) {
                $table->unsignedTinyInteger('market_tier')->default(7)->after('loose_tier');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('price_offer_to', function (Blueprint $table) {
            $dropCols = [];
            foreach (['carton_tier', 'loose_tier', 'market_tier'] as $col) {
                if (Schema::hasColumn('price_offer_to', $col)) {
                    $dropCols[] = $col;
                }
            }
            if (!empty($dropCols)) {
                $table->dropColumn($dropCols);
            }
        });

        Schema::table('offer_lists', function (Blueprint $table) {
            $table->unsignedInteger('pack_ctn')->default(0)->change();
            $table->unsignedInteger('loos_ctn')->default(0)->change();
        });
    }
};
