package com.rustudio.companion

import android.accessibilityservice.AccessibilityService
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo
import android.os.Bundle
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context

class MetaAiAccessibilityService : AccessibilityService() {
    private var lastCaptured = ""
    override fun onAccessibilityEvent(event: AccessibilityEvent?) {
        val prefs=getSharedPreferences("bridge", MODE_PRIVATE)
        val root=rootInActiveWindow ?: return
        val pending=prefs.getString("pending_prompt", null)
        if (!pending.isNullOrBlank() && !prefs.getBoolean("prompt_sent", false)) {
            val field=findEditable(root)
            if(field!=null) {
                val args=Bundle().apply { putCharSequence(AccessibilityNodeInfo.ACTION_ARGUMENT_SET_TEXT_CHARSEQUENCE, pending) }
                if(field.performAction(AccessibilityNodeInfo.ACTION_SET_TEXT,args)) {
                    val send=findSendButton(root)
                    if(send!=null) send.performAction(AccessibilityNodeInfo.ACTION_CLICK)
                    prefs.edit().putBoolean("prompt_sent",true).remove("pending_prompt").apply()
                }
            }
        } else if(prefs.getBoolean("prompt_sent",false)) {
            val collected=StringBuilder()
            collectVisibleText(root,collected)
            val text=collected.toString().trim()
            if(text.length>80 && text!=lastCaptured) {
                lastCaptured=text
                prefs.edit().putString("latest_reply",text).apply()
            }
        }
    }
    private fun findEditable(node:AccessibilityNodeInfo):AccessibilityNodeInfo? {
        if(node.isEditable && node.isEnabled) return node
        for(i in 0 until node.childCount) findEditable(node.getChild(i) ?: continue)?.let { return it }
        return null
    }
    private fun findSendButton(node:AccessibilityNodeInfo):AccessibilityNodeInfo? {
        val desc=(node.contentDescription?.toString()+" "+node.text?.toString()).lowercase()
        if(node.isClickable && (desc.contains("send") || desc.contains("submit"))) return node
        for(i in 0 until node.childCount) findSendButton(node.getChild(i) ?: continue)?.let { return it }
        return null
    }
    private fun collectVisibleText(node:AccessibilityNodeInfo,out:StringBuilder) {
        val value=node.text?.toString()?.trim()
        if(!value.isNullOrEmpty() && out.length<12000) out.append(value).append("\n")
        for(i in 0 until node.childCount) collectVisibleText(node.getChild(i) ?: continue,out)
    }
    override fun onInterrupt() {}
}
