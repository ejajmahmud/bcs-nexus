package com.bcsnexus.app;

import android.app.Activity;
import android.app.Instrumentation;
import android.content.Intent;
import android.os.Bundle;
import android.view.ViewGroup;
import android.webkit.WebView;
import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.TimeUnit;

/** Run with adb shell am instrument -w com.bcsnexus.app.test/com.bcsnexus.app.OfflineCheck
 *  on a disposable emulator. Adds one test answer and bookmark to that device.
 */
public final class OfflineCheck extends Instrumentation {
    private WebView web;
    private Activity screen;

    @Override public void onCreate(Bundle args) {
        super.onCreate(args);
        start();
    }

    private String evaluate(String code) throws Exception {
        ArrayBlockingQueue<String> reply = new ArrayBlockingQueue<>(1);
        runOnMainSync(() -> web.evaluateJavascript(code, value -> reply.offer(String.valueOf(value))));
        return reply.poll(8, TimeUnit.SECONDS);
    }

    private void expect(String condition) throws Exception {
        long until = System.currentTimeMillis() + 12000;
        while (System.currentTimeMillis() < until) {
            if ("true".equals(evaluate("Boolean(" + condition + ")"))) return;
            Thread.sleep(150);
        }
        throw new AssertionError(condition + " failed. Screen: " +
            evaluate("document.body.innerText.slice(0,250)"));
    }

    private void launch() throws Exception {
        Intent open = new Intent(getTargetContext(), MainActivity.class);
        open.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        screen = startActivitySync(open);
        runOnMainSync(() -> {
            ViewGroup content = screen.findViewById(android.R.id.content);
            web = (WebView)((ViewGroup)content.getChildAt(0)).getChildAt(0);
        });
        expect("document.querySelector('.hero') && document.querySelector('#search')");
        expect("document.documentElement.scrollWidth <= window.innerWidth");
    }

    @Override public void onStart() {
        Bundle report = new Bundle();
        try {
            launch();
            evaluate("document.querySelector('[data-action=years]').click()");
            if ("true".equals(evaluate("!!document.querySelector('[data-action=adapted]')"))) {
                expect("document.querySelectorAll('[data-action^=\"paper:y\"]').length===41");
                evaluate("document.querySelector('[data-action=\"paper:y46\"]').click()");
                evaluate("document.querySelector('[data-action=\"item:46.16~y46\"]').click()");
                evaluate("document.querySelector('[data-action=\"choose:2\"]').click()");
                expect("document.querySelector('.explain') && !document.querySelector('.option.right')");
                evaluate("document.querySelector('[data-action=years]').click()");
                evaluate("document.querySelector('[data-action=adapted]').click()");
            }
            expect("document.querySelectorAll('[data-action^=\"year:\"]').length>=42");
            evaluate("document.querySelector('[data-action=\"year:51\"]').click()");
            expect("document.body.innerText.includes('Special MCQ')");
            evaluate("document.querySelector('[data-action=\"one:51.28\"]').click()");
            if ("true".equals(evaluate("!!document.querySelector('[data-action=replace]')"))) {
                evaluate("document.querySelector('[data-action=replace]').click()");
            }
            expect("document.querySelectorAll('.option').length===4");
            evaluate("document.querySelector('[data-action=\"pick:1\"]').click()");
            expect("document.querySelector('.explain') && document.querySelector('.wrong')");
            evaluate("document.querySelector('[data-action=save][aria-pressed=false]')?.click()");
            expect("document.querySelector('[data-action=save][aria-pressed=true]')");
            runOnMainSync(() -> screen.finish());
            waitForIdleSync();
            launch();
            evaluate("document.querySelector('.hero').click()");
            expect("document.querySelector('.explain') && document.querySelector('[data-action=save][aria-pressed=true]')");
            evaluate("document.querySelector('[data-action=next]').click()");
            expect("document.body.innerText.includes('0 / 1')");
            report.putString("result","PASS: offline launch, archive, choices, solution, local resume and score");
            finish(Activity.RESULT_OK,report);
        } catch (Throwable failure) {
            report.putString("error",failure.toString());
            finish(Activity.RESULT_CANCELED,report);
        }
    }
}
