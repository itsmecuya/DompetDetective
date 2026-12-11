package com.dompetdetective.data.local

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase

@Database(
    entities = [
        WalletAccountEntity::class,
        WalletTransferEntity::class,
        TransactionEntity::class,
        SavingsGoalEntity::class,
        BudgetEntity::class,
        DebtEntity::class,
        MissionEntity::class
    ],
    version = 1,
    exportSchema = false
)
abstract class DompetDatabase : RoomDatabase() {
    abstract fun dompetDao(): DompetDao

    companion object {
        private const val DB_NAME = "dompet_detective_vault.db"

        @Volatile
        private var instance: DompetDatabase? = null

        fun getInstance(context: Context): DompetDatabase {
            return instance ?: synchronized(this) {
                instance ?: Room.databaseBuilder(
                    context.applicationContext,
                    DompetDatabase::class.java,
                    DB_NAME
                )
                    // Non-destructive policy: never silently wipe user financial data on schema bumps.
                    // Future versions must attach explicit Migration(n, n+1) blocks.
                    .build()
                    .also { instance = it }
            }
        }
    }
}
