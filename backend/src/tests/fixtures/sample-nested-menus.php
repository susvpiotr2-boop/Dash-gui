<?php

// Main Menu
function showMainMenu($chatId, $bot) {
    $keyboard = [
        'inline_keyboard' => [
            [
                ['text' => 'Products', 'callback_data' => 'products'],
                ['text' => 'Cart', 'callback_data' => 'cart']
            ],
            [
                ['text' => 'My Orders', 'callback_data' => 'orders']
            ]
        ]
    ];

    $bot->sendMessage([
        'chat_id' => $chatId,
        'text' => 'Welcome to our shop!',
        'reply_markup' => json_encode($keyboard)
    ]);
}

// Products Menu
function showProductsMenu($chatId, $bot) {
    $keyboard = [
        'inline_keyboard' => [
            [
                ['text' => 'Electronics', 'callback_data' => 'cat_electronics'],
                ['text' => 'Clothing', 'callback_data' => 'cat_clothing']
            ],
            [
                ['text' => 'Books', 'callback_data' => 'cat_books'],
                ['text' => 'Food', 'callback_data' => 'cat_food']
            ],
            [
                ['text' => 'Back', 'callback_data' => 'main_menu']
            ]
        ]
    ];

    $bot->sendMessage([
        'chat_id' => $chatId,
        'text' => 'Choose a category:',
        'reply_markup' => json_encode($keyboard)
    ]);
}

// Cart Menu
function showCartMenu($chatId, $bot) {
    $keyboard = [
        'inline_keyboard' => [
            [
                ['text' => 'Checkout', 'callback_data' => 'checkout'],
                ['text' => 'Clear Cart', 'callback_data' => 'clear_cart']
            ],
            [
                ['text' => 'Back', 'callback_data' => 'main_menu']
            ]
        ]
    ];

    $bot->sendMessage([
        'chat_id' => $chatId,
        'text' => 'Your cart:',
        'reply_markup' => json_encode($keyboard)
    ]);
}
