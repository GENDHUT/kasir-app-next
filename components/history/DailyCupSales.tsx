"use client";

import { useEffect, useState } from "react";
import { getDailyCupSales } from "@/server/history";
import type { DailyCupSalesResult } from "@/server/history";

type DailyCupSalesProps = {
    initialDate: string;
    initialData: DailyCupSalesResult;
};

function formatDateLabel(dateKey: string) {
    const [year, month, day] = dateKey.split("-").map(Number);

    if (!year || !month || !day) return dateKey;

    return new Intl.DateTimeFormat("id-ID", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "UTC",
    }).format(new Date(Date.UTC(year, month - 1, day)));
}

function formatNumber(value: number) {
    return new Intl.NumberFormat("id-ID").format(value);
}

function formatCurrency(value: number) {
    return new Intl.NumberFormat("id-ID", {
        style: "currency",
        currency: "IDR",
        maximumFractionDigits: 0,
    }).format(value);
}

function MenuImage({
    src,
    alt,
}: {
    src: string | null;
    alt: string;
}) {
    const [hasError, setHasError] = useState(false);

    if (!src || hasError) {
        return (
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-muted text-2xl">
                ☕
            </div>
        );
    }

    return (
        <img
            src={src}
            alt={alt}
            loading="lazy"
            onError={() => setHasError(true)}
            className="h-16 w-16 shrink-0 rounded-xl bg-muted object-cover"
        />
    );
}

export default function DailyCupSales({
    initialDate,
    initialData,
}: DailyCupSalesProps) {
    const [selectedDate, setSelectedDate] = useState(initialDate);
    const [sales, setSales] = useState(initialData);
    const [isLoading, setIsLoading] = useState(false);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    async function handleDateChange(nextDate: string) {
        setSelectedDate(nextDate);
        setErrorMessage(null);
        setIsModalOpen(false);

        if (!nextDate) {
            setSales({ date: "", totalCups: 0, totalRevenue: 0, items: [] });
            return;
        }

        setIsLoading(true);

        try {
            const result = await getDailyCupSales(nextDate);
            setSales(result);
        } catch (error) {
            console.error("Gagal mengambil penjualan cup harian:", error);
            setSales({ date: nextDate, totalCups: 0, totalRevenue: 0, items: [] });
            setErrorMessage(
                error instanceof Error
                    ? error.message
                    : "Gagal memuat data penjualan. Silakan coba lagi."
            );
        } finally {
            setIsLoading(false);
        }
    }

    useEffect(() => {
        if (!isModalOpen) return;

        function handleEscape(event: KeyboardEvent) {
            if (event.key === "Escape") setIsModalOpen(false);
        }

        window.addEventListener("keydown", handleEscape);
        return () => window.removeEventListener("keydown", handleEscape);
    }, [isModalOpen]);

    const dateLabel = selectedDate ? formatDateLabel(selectedDate) : "tanggal ini";
    const hasSales = sales.totalCups > 0 && sales.items.length > 0;

    return (
        <section className="rounded-2xl border bg-card p-4 shadow-sm sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h2 className="text-lg font-semibold tracking-tight">
                        Penjualan Cup Harian
                    </h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Pilih tanggal untuk melihat menu dan varian yang terjual.
                    </p>
                </div>

                <div className="w-full sm:w-auto">
                    <label
                        htmlFor="daily-cup-sales-date"
                        className="mb-1.5 block text-sm font-medium"
                    >
                        Pilih tanggal
                    </label>
                    <input
                        id="daily-cup-sales-date"
                        type="date"
                        value={selectedDate}
                        disabled={isLoading}
                        onChange={(event) => void handleDateChange(event.target.value)}
                        className="h-11 w-full rounded-lg border bg-background px-3 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-60 sm:w-[190px]"
                    />
                </div>
            </div>

            <div className="mt-4">
                {isLoading ? (
                    <div className="flex min-h-16 items-center justify-center gap-2 rounded-xl border bg-muted/30 px-4 text-sm text-muted-foreground">
                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent" />
                        Memuat data penjualan...
                    </div>
                ) : errorMessage ? (
                    <div
                        role="alert"
                        className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive"
                    >
                        {errorMessage}
                    </div>
                ) : hasSales ? (
                    <button
                        type="button"
                        onClick={() => setIsModalOpen(true)}
                        aria-haspopup="dialog"
                        className="flex min-h-16 w-full items-center justify-between gap-3 rounded-xl border bg-muted/30 px-4 py-3 text-left transition hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                        <span className="min-w-0">
                            <span className="block text-sm text-muted-foreground">
                                Total cup terjual pada {dateLabel}
                            </span>
                            <span className="mt-1 block text-sm font-semibold text-foreground">
                                Total pendapatan: {formatCurrency(sales.totalRevenue)}
                            </span>
                            <span className="mt-1 block text-xs text-primary">
                                Ketuk untuk melihat detail menu dan varian
                            </span>
                        </span>
                        <span className="flex shrink-0 items-center gap-2 text-lg font-bold tabular-nums">
                            {formatNumber(sales.totalCups)} cup
                            <span aria-hidden="true" className="text-muted-foreground">
                                →
                            </span>
                        </span>
                    </button>
                ) : (
                    <div className="rounded-xl border border-dashed px-4 py-5 text-center">
                        <p className="font-medium">Tidak ada transaksi</p>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Tidak ditemukan penjualan selesai pada {dateLabel}.
                        </p>
                    </div>
                )}
            </div>

            {isModalOpen && hasSales && (
                <div
                    className="fixed inset-0 z-[100] flex items-end justify-center bg-black/55 p-0 sm:items-center sm:p-4"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) {
                            setIsModalOpen(false);
                        }
                    }}
                >
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="daily-cup-sales-modal-title"
                        className="flex max-h-[88dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-2xl bg-background shadow-2xl sm:rounded-2xl"
                    >
                        <div className="flex items-start justify-between gap-3 border-b p-4 sm:p-5">
                            <div className="min-w-0">
                                <h3
                                    id="daily-cup-sales-modal-title"
                                    className="text-lg font-semibold"
                                >
                                    Detail Cup Terjual
                                </h3>
                                <p className="mt-1 text-sm text-muted-foreground">
                                    {dateLabel}
                                </p>
                                <p className="mt-2 text-sm font-semibold">
                                    Total {formatNumber(sales.totalCups)} cup
                                </p>
                                <p className="mt-1 text-sm font-semibold text-primary">
                                    Total pendapatan: {formatCurrency(sales.totalRevenue)}
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={() => setIsModalOpen(false)}
                                aria-label="Tutup detail penjualan"
                                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border text-xl text-muted-foreground transition hover:bg-muted"
                            >
                                ×
                            </button>
                        </div>

                        <div className="min-h-0 space-y-3 overflow-y-auto p-4 sm:p-5">
                            {sales.items.map((item) => (
                                <div
                                    key={item.id}
                                    className="flex items-center gap-3 rounded-xl border p-3"
                                >
                                    <MenuImage src={item.imageUrl} alt={item.menuName} />

                                    <div className="min-w-0 flex-1">
                                        <p className="break-words font-semibold">
                                            {item.menuName}
                                        </p>
                                        <p className="mt-0.5 text-sm text-muted-foreground">
                                            {item.variantName}
                                        </p>
                                    </div>

                                    <div className="shrink-0 text-right">
                                        <p className="text-lg font-bold tabular-nums">
                                            {formatNumber(item.quantity)}
                                        </p>
                                        <p className="text-xs text-muted-foreground">cup</p>
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div className="border-t p-4 sm:p-5">
                            <button
                                type="button"
                                onClick={() => setIsModalOpen(false)}
                                className="h-11 w-full rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
                            >
                                Tutup
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </section>
    );
}
