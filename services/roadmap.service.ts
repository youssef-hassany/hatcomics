import { prisma } from "@/lib/db";
import { removeMedia } from "@/lib/media";
import { mediaService } from "@/services/media.service";

class RoadmapService {
  async deleteUserRoadmaps(userId: string) {
    const media = await mediaService.ofRoadmaps({ createdBy: userId });
    await prisma.roadmap.deleteMany({
      where: {
        createdBy: userId,
      },
    });
    removeMedia(media);
  }
}

export const roadmapService = new RoadmapService();
