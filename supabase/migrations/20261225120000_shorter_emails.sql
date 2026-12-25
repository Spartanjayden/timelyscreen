-- Shorter wording for the emails we send. Nothing else changes: same emails, same moments, same links apart
-- from “started”, which now opens the device page.
create or replace function ts_private.render(template text, v jsonb) returns jsonb
language plpgsql stable set search_path = '' as $$
declare
  site text := ts_private.setting('site_url'); page text := site || '/devices/' || coalesce(v->>'id', '');
  day text := to_char((v->>'until')::timestamptz at time zone 'UTC', 'FMMonth FMDD, YYYY, HH24:MI "UTC"');
  subject text; lines text[]; label text; link text; body text; html text;
  esc text;
begin
  case template
  when 'ticket_received' then subject := 'We have your message (' || (v->>'reference') || ')';
    lines := array['Your reference is ' || (v->>'reference') || '.', 'We’ll reply to this address. Never send us a passcode, an Apple password or a card number.'];
  when 'ticket_team' then subject := 'Support: ' || (v->>'reference') || ' (' || (v->>'topic') || ')';
    lines := array['There is a message waiting.']; label := 'Open support'; link := site || '/operator';
  when 'ticket_reply' then subject := 'Reply to ' || (v->>'reference');
    lines := string_to_array(v->>'body', E'\n\n');
    if (v->>'member')::boolean then label := 'Reply'; link := site || '/support'; end if;
  when 'started' then subject := 'You are all set';
    lines := array['Your limits on ' || (v->>'device') || ' are locked for ' || (v->>'days') || case when v->>'days' = '1' then ' day' else ' days' end || ', until ' || day || '.',
      'We’ll email you when it ends.'];
    label := 'See your device'; link := page;
  when 'ended' then subject := 'Your date has arrived';
    lines := array['The time you set for ' || (v->>'device') || ' has ended. You can now extend it or get your code. Your limits stay on until you change them.'];
    label := 'Extend or get my code'; link := page;
  when 'emergency_confirm' then subject := 'Confirm your request';
    lines := array['You asked for early access to ' || (v->>'device') || '. ' || case when (v->>'review')::boolean then 'Confirm that it was you, and a person will look at it.' else 'Confirm that it was you, and a 24 hour wait begins.' end, 'The link lasts one hour. If this wasn’t you, ignore this message and change your password.'];
    label := 'Yes, it was me'; link := page || '/emergency?token=' || (v->>'token');
  when 'emergency_waiting' then subject := 'Your request is confirmed';
    lines := array['Your code for ' || (v->>'device') || ' can be opened from ' || day || ', for two days after that.', 'You can cancel the request at any time.'];
    label := 'See or cancel the request'; link := page;
  when 'emergency_review' then subject := 'Your request is confirmed';
    lines := array['A person will read your request for ' || (v->>'device') || ' and reply. Because you’ve asked before, it doesn’t open by itself.', 'If someone is in danger, call your local emergency number. Calls always work.'];
    label := 'See or cancel the request'; link := page;
  when 'mind_waiting' then subject := 'You asked to stop early';
    lines := array['You asked to stop early on ' || (v->>'device') || '. Your code can be opened from ' || day || ', for 12 hours. If you don’t open it, your limits stay on.', 'You can cancel at any time.'];
    label := 'See or cancel the request'; link := page;
  when 'urgent_waiting' then subject := 'We have your request';
    lines := array['A person will read your request for ' || (v->>'device') || ' and can open your code sooner. If nobody has by ' || day || ', you can open it yourself, for 12 hours.', 'Calls and the apps you allowed still work. If someone is in danger, call your local emergency number.'];
    label := 'See or cancel the request'; link := page;
  when 'opened_early' then subject := 'Your code was opened';
    lines := array['The code for ' || (v->>'device') || ' was opened before its date, from your account. If this wasn’t you, change your password and contact us.'];
    label := 'Get help'; link := site || '/support';
  when 'emergency_open' then subject := 'Your request is ready';
    lines := array['You can now open your code for ' || (v->>'device') || '.']; label := 'Open it'; link := page;
  when 'emergency_released' then subject := 'Your code was opened';
    lines := array['The code for ' || (v->>'device') || ' was shown early, after an emergency request. If this wasn’t you, change your password and contact us.'];
    label := 'Get help'; link := site || '/support';
  when 'emergency_team' then subject := 'Emergency request (' || (v->>'reason') || ')';
    lines := array['Someone has asked for early access.']; label := 'Open support'; link := site || '/operator';
  end case;
  body := array_to_string(lines, E'\n\n') || coalesce(E'\n\n' || label || ': ' || link, '') || E'\n\nDETOXX\n' || site;
  esc := replace(replace(replace(replace(array_to_string(lines, E'\n\n'), '&', '&amp;'), '<', '&lt;'), '>', '&gt;'), '"', '&quot;');
  html := '<div style="font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif;max-width:480px;margin:0 auto;padding:32px 20px;color:#0e0d0c;font-size:16px;line-height:1.55">'
    || '<p style="font-weight:800;letter-spacing:.02em;margin:0 0 28px">DETO<span style="color:#c8260b">XX</span></p><p style="margin:0 0 16px">'
    || replace(replace(esc, E'\n\n', '</p><p style="margin:0 0 16px">'), E'\n', '<br>') || '</p>'
    || coalesce('<p style="margin:28px 0"><a href="' || link || '" style="background:#0e0d0c;color:#fff;text-decoration:none;padding:13px 22px;display:inline-block;font-weight:600">' || label || '</a></p>', '')
    || '</div>';
  return jsonb_build_object('subject', subject, 'text', body, 'html', html);
end $$;

revoke execute on function ts_private.render(text, jsonb) from public, anon, authenticated;
