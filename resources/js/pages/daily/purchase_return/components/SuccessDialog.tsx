import React from "react";
import { 
  Check, 
  X, 
  Printer, 
  Eye, 
  Plus, 
  Layout, 
  Receipt,
  MessageCircle 
} from "lucide-react";
import { WhatsAppSlipModal } from "@/components/WhatsApp/WhatsAppSlipModal";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

interface SuccessDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  invoiceNo: string;
  saleId: number | string;
  onReturn: () => void;
  customerName?: string;
  totalAmount?: number;
  countItems?: number;
  countFull?: number;
  countPcs?: number;
  totalDiscount?: number;
  type?: 'create' | 'edit';
}

export const SuccessDialog: React.FC<SuccessDialogProps> = ({
  open,
  onOpenChange,
  invoiceNo,
  saleId,
  onReturn,
  customerName = "Ali Khan",
  totalAmount = 0,
  countItems = 0,
  countFull = 0,
  countPcs = 0,
  totalDiscount = 0,
  type = 'create'
}) => {
  const iframeRef = React.useRef<HTMLIFrameElement | null>(null);
  const [waOpen, setWaOpen] = React.useState(false);

  React.useEffect(() => {
    return () => {
      if (iframeRef.current && document.body.contains(iframeRef.current)) {
        document.body.removeChild(iframeRef.current);
      }
    };
  }, []);

  const handleDirectPrint = (format: 'small' | 'big') => {
    if (!saleId) return;

    // Create a hidden iframe
    const iframe = document.createElement("iframe");
    iframe.style.position = "fixed";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "none";
    iframe.style.opacity = "0";
    iframe.src = `/purchase-return/${saleId}/pdf?format=${format}`;
    
    if (iframeRef.current && document.body.contains(iframeRef.current)) {
      document.body.removeChild(iframeRef.current);
    }
    
    iframeRef.current = iframe;
    document.body.appendChild(iframe);

    // Trigger print when loaded
    iframe.onload = () => {
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } catch (e) {
        console.error("Direct print failed, fallback to new tab:", e);
        window.open(iframe.src, '_blank');
      }
    };
  };

  return (
    <>
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[420px] p-0 overflow-hidden border-none shadow-2xl bg-[#0A0B10] rounded-[2rem]">
        {/* Header Section */}
        <div className="bg-[#F97316] p-8 text-center relative">
          <button 
             onClick={() => onOpenChange(false)}
             className="absolute top-4 right-4 text-white/60 hover:text-white transition-all outline-none"
          >
            <X size={20} strokeWidth={3} />
          </button>
          
          <div className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-6 border-4 border-white/30 shadow-lg">
             <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center">
                <Check size={28} className="text-[#F97316]" strokeWidth={4} />
             </div>
          </div>
          
          <DialogTitle className="text-2xl font-black text-white m-0 leading-tight">
             {type === 'edit' ? 'Purchase Return Updated Successfully!' : 'Purchase Return Created Successfully!'}
          </DialogTitle>
          <p className="text-white/80 text-[11px] font-bold mt-2 font-mono uppercase tracking-wider">
             Invoice record saved with ID: {invoiceNo}
          </p>
        </div>

        {/* Transaction Overview Body */}
        <div className="p-8 space-y-6">
           {/* Contact & Amount Row */}
           <div className="flex justify-between items-end">
              <div className="flex flex-col gap-1">
                 <span className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Supplier</span>
                 <span className="text-xl font-black text-white uppercase tracking-tight">{customerName}</span>
              </div>
              <div className="flex flex-col items-end gap-1">
                 <span className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Invoice Amount</span>
                 <span className="text-3xl font-black text-[#F97316] tracking-tighter italic">
                    <span className="text-base not-italic mr-1">Rs</span>{totalAmount.toLocaleString()}
                 </span>
              </div>
           </div>

           <div className="h-px bg-zinc-800/50 w-full" />

           {/* Stats Row */}
           <div className="grid grid-cols-3 gap-3">
              <div className="bg-[#161821] p-4 rounded-2xl flex flex-col items-center gap-2 border border-zinc-800/50">
                 <span className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">Items</span>
                 <span className="text-2xl font-black text-white">{countItems}</span>
              </div>
              <div className="bg-[#161821] p-4 rounded-2xl flex flex-col items-center gap-2 border border-zinc-800/50">
                 <span className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">Full</span>
                 <span className="text-2xl font-black text-white">{countFull}</span>
              </div>
              <div className="bg-[#161821] p-4 rounded-2xl flex flex-col items-center gap-2 border border-zinc-800/50">
                 <span className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">Pcs</span>
                 <span className="text-2xl font-black text-white">{countPcs}</span>
              </div>
           </div>

           {/* Discount Box */}
           <div className="bg-[#F97316]/5 border border-[#F97316]/30 p-5 rounded-2xl flex justify-between items-center group hover:bg-[#F97316]/10 transition-all">
              <span className="text-xs font-black text-[#F97316] uppercase tracking-widest leading-none">Total Discount</span>
              <span className="text-xl font-black text-[#F97316] tracking-tighter">
                 <span className="text-sm mr-1">Rs</span>{totalDiscount.toLocaleString()}
              </span>
           </div>

           {/* Action Buttons Grid (2x2) */}
           <div className="grid grid-cols-2 gap-3 pt-2">
              <Button 
                onClick={() => handleDirectPrint('small')}
                variant="outline" 
                className="h-14 rounded-2xl border-zinc-800 bg-transparent text-white font-black uppercase text-[10px] tracking-widest gap-3 hover:bg-zinc-800 hover:border-zinc-700 transition-all group"
              >
                 <Receipt size={18} className="text-zinc-500 group-hover:text-white transition-colors" />
                 Thermal Print
              </Button>
              
              <Button 
                onClick={() => handleDirectPrint('big')}
                className="h-14 rounded-2xl bg-[#F97316] text-white font-black uppercase text-[10px] tracking-widest gap-3 hover:bg-[#EA580C] shadow-xl shadow-orange-500/20 active:scale-95 transition-all"
              >
                 <Layout size={18} />
                 A4 Print
              </Button>

              <Button 
                onClick={() => window.open(`/purchase-return/${saleId}/show`, '_blank')}
                variant="outline" 
                className="h-14 rounded-2xl border-zinc-800 bg-transparent text-zinc-400 font-black uppercase text-[10px] tracking-widest gap-3 hover:bg-zinc-800 hover:text-white transition-all group"
              >
                 <Eye size={18} className="text-zinc-600 group-hover:text-white transition-colors" />
                 View Invoice
              </Button>

              <Button 
                onClick={onReturn}
                className="h-14 rounded-2xl border border-orange-500/30 bg-transparent text-orange-500 font-black uppercase text-[10px] tracking-widest gap-3 hover:bg-orange-50/10 hover:border-orange-500 transition-all group"
              >
                 {type === 'edit' ? (
                    <>
                       <Layout size={18} className="text-orange-500" />
                       Back to List
                    </>
                 ) : (
                    <>
                       <Plus size={18} className="text-orange-500 animate-pulse" />
                       Create New
                    </>
                 )}
              </Button>
              <Button 
                onClick={() => setWaOpen(true)}
                className="col-span-2 h-12 rounded-2xl bg-[#128C7E] hover:bg-[#075E54] text-white font-black uppercase text-[10px] tracking-widest gap-2.5 shadow-lg shadow-emerald-900/30 active:scale-[0.99] transition-all"
              >
                 <MessageCircle size={18} />
                 WhatsApp A4 Slip
              </Button>
           </div>
        </div>
      </DialogContent>
    </Dialog>

    <WhatsAppSlipModal
      open={waOpen}
      onOpenChange={setWaOpen}
      type="purchase_return"
      recordId={saleId}
    />
    </>
  );
};
