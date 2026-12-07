<?php

namespace App\Http\Controllers;

use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Session;
use Inertia\Inertia;
use Inertia\Response;

class OrderController
{
    public function index(): Response
    {
        return Inertia::render('Orders/Index', [
            'orders' => Session::get('orders', self::seed()),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate(['customer' => ['required', 'string', 'max:120']]);
        $orders = Session::get('orders', self::seed());
        array_unshift($orders, [
            'id' => max(array_column($orders, 'id')) + 1,
            'customer' => $data['customer'],
            'status' => 'open',
            'total' => 0,
        ]);
        Session::put('orders', $orders);

        return to_route('orders');
    }

    public function ship(Request $request): RedirectResponse
    {
        $ids = array_map('intval', $request->input('ids', []));
        $orders = array_map(
            fn (array $order) => in_array($order['id'], $ids, true) ? [...$order, 'status' => 'shipped'] : $order,
            Session::get('orders', self::seed()),
        );
        Session::put('orders', $orders);

        return back();
    }

    /** @return list<array{id: int, customer: string, status: string, total: float}> */
    private static function seed(): array
    {
        return [
            ['id' => 10471, 'customer' => 'Bergmann Logistik GmbH', 'status' => 'open', 'total' => 4120.0],
            ['id' => 10472, 'customer' => 'Marine Supply BV', 'status' => 'shipped', 'total' => 1890.5],
            ['id' => 10473, 'customer' => 'Heidelberg Print Sp. z o.o.', 'status' => 'cancelled', 'total' => 920.0],
            ['id' => 10474, 'customer' => 'Bergen Sjømat AS', 'status' => 'open', 'total' => 12410.0],
        ];
    }
}
