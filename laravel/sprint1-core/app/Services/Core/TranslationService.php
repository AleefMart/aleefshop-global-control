<?php

namespace App\Services\Core;

use App\Models\Core\Translation;
use Illuminate\Support\Facades\Http;
use RuntimeException;

/**
 * Google Cloud Translation (v2 REST) — detect + translate, cached in core_translations.
 * Key stays on the server (GOOGLE_TRANSLATE_KEY); browsers and Flutter call our API, never Google directly.
 */
class TranslationService
{
    private const BASE = 'https://translation.googleapis.com/language/translate/v2';

    private function key(): string
    {
        $k = config('services.google_translate.key');
        if (! $k) throw new RuntimeException('GOOGLE_TRANSLATE_KEY is not configured');
        return $k;
    }

    public function detect(string $text): array
    {
        $res = Http::timeout(10)->asForm()->post(self::BASE.'/detect', ['key' => $this->key(), 'q' => $text])->throw()->json();
        $d = $res['data']['detections'][0][0] ?? null;
        return ['language' => $d['language'] ?? 'und', 'confidence' => (float) ($d['confidence'] ?? 0)];
    }

    /** @param string[] $texts */
    public function translate(array $texts, string $target, ?string $source = null): array
    {
        $out = [];
        $missing = [];
        foreach ($texts as $i => $t) {
            $hash = hash('sha256', ($source ?? '').'|'.$t);
            $cached = Translation::where(['source_hash' => $hash, 'target_lang' => $target])->value('translated');
            $cached !== null ? $out[$i] = $cached : $missing[$i] = [$t, $hash];
        }
        if ($missing) {
            $payload = ['key' => $this->key(), 'target' => $target, 'format' => 'text', 'q' => array_column($missing, 0)];
            if ($source) $payload['source'] = $source;
            $res = Http::timeout(15)->asForm()->post(self::BASE, $payload)->throw()->json('data.translations', []);
            foreach (array_keys($missing) as $n => $i) {
                $tr = $res[$n]['translatedText'] ?? $missing[$i][0];
                $out[$i] = $tr;
                Translation::updateOrCreate(['source_hash' => $missing[$i][1], 'target_lang' => $target],
                    ['source_lang' => $source ?? ($res[$n]['detectedSourceLanguage'] ?? null), 'translated' => $tr]);
            }
        }
        ksort($out);
        return array_values($out);
    }
}
