<?php

// Main Menu
$keyboard = [
    'inline_keyboard' => [
        [
            ['text' => 'Settings', 'callback_data' => 'settings'],
            ['text' => 'Help', 'callback_data' => 'help']
        ],
        [
            ['text' => 'Visit Website', 'url' => 'https://example.com']
        ],
        [
            ['text' => 'About', 'callback_data' => 'about'],
            ['text' => 'Contact', 'callback_data' => 'contact'],
            ['text' => 'FAQ', 'callback_data' => 'faq']
        ]
    ]
];

$bot->sendMessage([
    'chat_id' => $chatId,
    'text' => 'Welcome! Choose an option:',
    'reply_markup' => json_encode($keyboard)
]);
