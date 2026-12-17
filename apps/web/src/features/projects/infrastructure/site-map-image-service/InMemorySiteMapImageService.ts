import type {
  SiteLocation,
  SiteMapImage,
  SiteMapImageGateway,
} from "../../core/site-map/SiteMapImageGateway";

export class InMemorySiteMapImageService implements SiteMapImageGateway {
  readonly requestedLocations: SiteLocation[] = [];

  private answer: () => Promise<SiteMapImage> = () =>
    Promise.reject(new Error("No site map image in memory"));

  _willReturn(image: SiteMapImage) {
    this.answer = () => Promise.resolve(image);
  }

  _willFail(error: Error) {
    this.answer = () => Promise.reject(error);
  }

  // Lets a test decide when, and whether, the image arrives.
  _willAnswerWith(answer: Promise<SiteMapImage>) {
    this.answer = () => answer;
  }

  getSiteMapImage(location: SiteLocation): Promise<SiteMapImage> {
    this.requestedLocations.push(location);
    return this.answer();
  }
}
