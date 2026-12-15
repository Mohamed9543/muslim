import { Schema, model, Document, Types } from 'mongoose';

export interface IDownloadedAudio extends Document {
  userId: Types.ObjectId;
  surah: number;
  reciterId: string;
  audioUrl: string;
  downloadedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const downloadedAudioSchema = new Schema<IDownloadedAudio>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    surah: { type: Number, required: true, min: 1, max: 114 },
    reciterId: { type: String, required: true },
    audioUrl: { type: String, required: true },
    downloadedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

downloadedAudioSchema.index({ userId: 1, surah: 1, reciterId: 1 }, { unique: true });

export const DownloadedAudio = model<IDownloadedAudio>('DownloadedAudio', downloadedAudioSchema);
