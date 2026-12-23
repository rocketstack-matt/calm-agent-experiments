import { expect, it, vi } from 'vitest';
import * as vscode from 'vscode';
import { CanvasPanel } from './extension/webview/canvas-panel';
import { initBridge, notifyCanvasChanged, setModelUpdateCallback } from './webview/stores/sync-bridge';

it('loads the host document and returns an unsaved webview edit', () => {
    const initial = JSON.stringify({nodes:[{'unique-id':'orders'}],relationships:[]});
    const edited = initial.replace('orders','payments');
    const delivered = vi.fn(), saved = vi.fn();
    const apply = vi.spyOn(vscode.workspace,'applyEdit').mockResolvedValue(true);
    const handlers = new EventTarget();
    vi.stubGlobal('window',handlers);
    const panel = Object.assign(Object.create(CanvasPanel.prototype),{
        log:{appendLine:vi.fn()}, syncCoordinator:{canvasChanged:()=>true}, pendingCanvasEdits:[],
        currentDocument:{uri:vscode.Uri.file('orders.json'),getText:()=>initial,positionAt:(i:number)=>i,save:saved},
        panel:{webview:{postMessage:(data:unknown)=>handlers.dispatchEvent(new MessageEvent('message',{data}))}},
    });
    const messages:unknown[]=[];
    vi.stubGlobal('acquireVsCodeApi',()=>({postMessage:(msg:unknown)=>{messages.push(msg);panel.handleMessage(msg)}}));
    setModelUpdateCallback(delivered);
    initBridge();
    expect(delivered).toHaveBeenCalledWith(initial,'file');
    notifyCanvasChanged(edited);
    expect(messages.at(-1)).toEqual({type:'canvasChanged',json:edited});
    expect(apply).toHaveBeenCalledOnce();
    const [change]=apply.mock.calls[0][0].edits;
    expect(change.newText).toBe(edited);
    expect(change.uri).toBe(panel.currentDocument.uri);
    expect(saved).not.toHaveBeenCalled();
    panel.currentReadonly=true;
    notifyCanvasChanged(initial);
    expect(apply).toHaveBeenCalledOnce();
    expect(panel.pendingCanvasEdits).toEqual([]);
});
