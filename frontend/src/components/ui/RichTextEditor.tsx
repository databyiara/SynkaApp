import React, { useCallback, useRef } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import { Plugin } from 'prosemirror-state';
import { StarterKit } from '@tiptap/starter-kit';
import { Highlight } from '@tiptap/extension-highlight';
import { TextAlign } from '@tiptap/extension-text-align';
import { Link } from '@tiptap/extension-link';
import { Image } from '@tiptap/extension-image';
import { Table } from '@tiptap/extension-table';
import { TableRow } from '@tiptap/extension-table-row';
import { TableCell } from '@tiptap/extension-table-cell';
import { TableHeader } from '@tiptap/extension-table-header';
import { 
  Bold, Italic, Strikethrough, Code, Highlighter, AlignLeft, 
  AlignCenter, AlignRight, List, ListOrdered, Quote, Heading1, Heading2, Image as ImageIcon, Link as LinkIcon
} from 'lucide-react';
import clsx from 'clsx';
import { db } from '../../db/db';

interface RichTextEditorProps {
  content: string;
  onChange: (html: string) => void;
  placeholder?: string;
  cardId?: string; // Needed for saving attachments
}

const MenuBar = ({ editor }: { editor: any }) => {
  if (!editor) return null;

  const addImage = useCallback(() => {
    const url = window.prompt('URL');
    if (url) {
      editor.chain().focus().setImage({ src: url }).run();
    }
  }, [editor]);

  const setLink = useCallback(() => {
    const previousUrl = editor.getAttributes('link').href;
    const url = window.prompt('URL', previousUrl);
    
    if (url === null) return;
    if (url === '') {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
      return;
    }
    editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run();
  }, [editor]);

  const ToolbarButton = ({ onClick, isActive, icon: Icon, title }: any) => (
    <button
      onClick={(e) => { e.preventDefault(); onClick(); }}
      className={clsx(
        "p-1.5 rounded-md transition-colors",
        isActive ? "bg-quantum-accent/20 text-quantum-accent" : "text-zinc-400 hover:bg-white/5 hover:text-white"
      )}
      title={title}
    >
      <Icon size={16} />
    </button>
  );

  return (
    <div className="flex flex-wrap items-center gap-1 p-2 border-b border-white/10 bg-[#09090b]/50 rounded-t-xl">
      <ToolbarButton onClick={() => editor.chain().focus().toggleBold().run()} isActive={editor.isActive('bold')} icon={Bold} title="Bold (Ctrl+B)" />
      <ToolbarButton onClick={() => editor.chain().focus().toggleItalic().run()} isActive={editor.isActive('italic')} icon={Italic} title="Italic (Ctrl+I)" />
      <ToolbarButton onClick={() => editor.chain().focus().toggleStrike().run()} isActive={editor.isActive('strike')} icon={Strikethrough} title="Strikethrough" />
      <ToolbarButton onClick={() => editor.chain().focus().toggleHighlight().run()} isActive={editor.isActive('highlight')} icon={Highlighter} title="Highlight" />
      <ToolbarButton onClick={() => editor.chain().focus().toggleCode().run()} isActive={editor.isActive('code')} icon={Code} title="Inline Code" />
      
      <div className="w-px h-5 bg-white/10 mx-1" />
      
      <ToolbarButton onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()} isActive={editor.isActive('heading', { level: 1 })} icon={Heading1} title="Heading 1" />
      <ToolbarButton onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} isActive={editor.isActive('heading', { level: 2 })} icon={Heading2} title="Heading 2" />
      <ToolbarButton onClick={() => editor.chain().focus().toggleBulletList().run()} isActive={editor.isActive('bulletList')} icon={List} title="Bullet List" />
      <ToolbarButton onClick={() => editor.chain().focus().toggleOrderedList().run()} isActive={editor.isActive('orderedList')} icon={ListOrdered} title="Ordered List" />
      <ToolbarButton onClick={() => editor.chain().focus().toggleBlockquote().run()} isActive={editor.isActive('blockquote')} icon={Quote} title="Quote" />
      
      <div className="w-px h-5 bg-white/10 mx-1" />

      <ToolbarButton onClick={() => editor.chain().focus().setTextAlign('left').run()} isActive={editor.isActive({ textAlign: 'left' })} icon={AlignLeft} title="Align Left" />
      <ToolbarButton onClick={() => editor.chain().focus().setTextAlign('center').run()} isActive={editor.isActive({ textAlign: 'center' })} icon={AlignCenter} title="Align Center" />
      <ToolbarButton onClick={() => editor.chain().focus().setTextAlign('right').run()} isActive={editor.isActive({ textAlign: 'right' })} icon={AlignRight} title="Align Right" />

      <div className="w-px h-5 bg-white/10 mx-1" />

      <ToolbarButton onClick={setLink} isActive={editor.isActive('link')} icon={LinkIcon} title="Link" />
      <ToolbarButton onClick={addImage} isActive={false} icon={ImageIcon} title="Image" />
    </div>
  );
};

export function RichTextEditor({ content, onChange, placeholder, cardId }: RichTextEditorProps) {
  
  // Custom extension to handle paste/drop of images
  const CustomImage = Image.extend({
    addProseMirrorPlugins() {
      return [
        new Plugin({
          props: {
            handlePaste: (view: any, event: ClipboardEvent) => {
              const items = event.clipboardData?.items;
              if (items) {
                for (const item of items) {
                  if (item.type.indexOf('image') === 0 && cardId) {
                    event.preventDefault();
                    const file = item.getAsFile();
                    if (file) {
                      handleFileUpload(file, view);
                    }
                    return true;
                  }
                }
              }
              return false;
            },
            handleDrop: (view: any, event: DragEvent, slice: any, moved: boolean) => {
              if (!moved && event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0] && cardId) {
                event.preventDefault();
                const file = event.dataTransfer.files[0];
                if (file.type.indexOf('image') === 0) {
                  handleFileUpload(file, view);
                }
                return true;
              }
              return false;
            },
          },
        }),
      ];
    },
  });

  const handleFileUpload = async (file: File, view: any) => {
    try {
      const attachmentId = crypto.randomUUID();
      await db.attachments.add({
        id: attachmentId,
        cardId: cardId!,
        filename: file.name,
        mimeType: file.type,
        data: file,
        createdAt: Date.now()
      });

      const objectUrl = URL.createObjectURL(file);
      const { schema } = view.state;
      const node = schema.nodes.image.create({ src: objectUrl, alt: attachmentId }); // use alt to store ID
      const transaction = view.state.tr.replaceSelectionWith(node);
      view.dispatch(transaction);
    } catch (err) {
      console.error("Failed to upload image", err);
    }
  };

  const editor = useEditor({
    extensions: [
      StarterKit,
      Highlight,
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      Link.configure({ openOnClick: false }),
      CustomImage,
      Table.configure({ resizable: true }),
      TableRow,
      TableHeader,
      TableCell,
    ],
    content,
    editorProps: {
      attributes: {
        class: 'prose prose-invert prose-sm sm:prose-base focus:outline-none max-w-none p-4 min-h-[150px]',
      },
    },
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML());
    },
  });

  return (
    <div className="border border-white/10 rounded-xl bg-[#0f0f12] overflow-hidden flex flex-col group focus-within:border-quantum-accent/50 transition-colors shadow-inner">
      <MenuBar editor={editor} />
      <div className="flex-1 overflow-y-auto max-h-[400px]">
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}
