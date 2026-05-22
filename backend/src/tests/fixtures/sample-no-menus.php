<?php

namespace App\Controllers;

class WebhookController
{
    public function handle($update)
    {
        $message = $update->getMessage();
        $text = $message->getText();

        if ($text === '/start') {
            return $this->sendWelcome($message->getChat()->getId());
        }

        return $this->sendEcho($message->getChat()->getId(), $text);
    }

    private function sendWelcome($chatId)
    {
        $this->bot->sendMessage([
            'chat_id' => $chatId,
            'text' => 'Welcome to the bot! Type /help for commands.'
        ]);
    }

    private function sendEcho($chatId, $text)
    {
        $this->bot->sendMessage([
            'chat_id' => $chatId,
            'text' => 'You said: ' . $text
        ]);
    }
}
