package com.rustudio.companion

import android.app.Activity
import android.content.Intent
import android.os.Bundle
import android.provider.Settings
import android.widget.*

class MainActivity : Activity() {
    private lateinit var status: TextView
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val root = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(24,32,24,24); setBackgroundColor(0xFF0B0E14.toInt()) }
        fun label(s:String, size:Float=15f) = TextView(this).apply { text=s; textSize=size; setTextColor(0xFFE8EAF0.toInt()) }
        root.addView(label("Rustudio Companion",24f))
        root.addView(label("Browser-based Meta AI bridge · no API key",13f))
        root.addView(Space(this).apply { minimumHeight=24 })
        status=label("1. Enable the accessibility service below.\n2. Sign in to Meta AI in your browser.\n3. Enter a prompt here to test the bridge.")
        root.addView(status)
        val prompt=EditText(this).apply { hint="Ask Meta AI to help with a Roblox script…"; minLines=4; gravity=android.view.Gravity.TOP; setTextColor(0xFFFFFFFF.toInt()); setHintTextColor(0xFF8791A2.toInt()) }
        root.addView(prompt, LinearLayout.LayoutParams(-1,0,1f))
        val enable=Button(this).apply { text="Enable accessibility service"; setOnClickListener { startActivity(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS)) } }
        root.addView(enable)
        val send=Button(this).apply { text="Open Meta AI and send prompt"; setOnClickListener {
            val value=prompt.text.toString().trim()
            if(value.isEmpty()){ status.text="Enter a prompt first."; return@setOnClickListener }
            getSharedPreferences("bridge", MODE_PRIVATE).edit().putString("pending_prompt",value).putBoolean("prompt_sent",false).apply()
            startActivity(Intent(Intent.ACTION_VIEW, android.net.Uri.parse("https://www.meta.ai/")))
            status.text="Meta AI opened. The companion will attempt to enter your prompt when its chat screen is ready."
        } }
        root.addView(send)
        val result=Button(this).apply { text="Show latest captured reply"; setOnClickListener {
            val reply=getSharedPreferences("bridge", MODE_PRIVATE).getString("latest_reply","No reply captured yet.")
            status.text=reply
        } }
        root.addView(result)
        setContentView(root)
    }
}
